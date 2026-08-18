import { randomBytes } from 'node:crypto';

import type {
  SchoolAdministrationMemberImportConfirmResult,
  SchoolAdministrationMemberImportIssue,
  SchoolAdministrationMemberImportPreview,
  SchoolAdministrationMemberImportPreviewRow,
} from '@teaching-plan-ai/contracts';
import { hashPasswordWithScrypt } from '@teaching-plan-ai/security';

import type { AuthenticatedPrincipal } from '../../authentication/application/authenticated-principal';
import type { CurrentContextIdentity } from '../../current-context/application/current-context.repository-port';
import {
  CurrentContextNotFoundError,
  CurrentContextRoleForbiddenError,
  type CurrentContextService,
} from '../../current-context/application/current-context.service';
import type { CurrentContext } from '../../current-context/application/current-context.types';
import {
  SchoolAdministrationConflictError,
  SchoolAdministrationForbiddenError,
  SchoolAdministrationValidationError,
} from './school-administration.service';
import type {
  ImportSchoolAdministrationMemberInputRow,
  SchoolAdministrationMemberImportRepository,
} from './school-administration-member-import.repository-port';
import {
  parseSchoolAdministrationMemberImport,
  type ParsedSchoolAdministrationMemberImportRow,
  type SchoolAdministrationMemberImportDocument,
} from './school-administration-member-import';

interface ResolvedImportRow {
  readonly parsed: ParsedSchoolAdministrationMemberImportRow;
  readonly subjectGroupId: string | null;
}

interface ImportAnalysis {
  readonly preview: SchoolAdministrationMemberImportPreview;
  readonly resolvedRows: readonly ResolvedImportRow[];
}

function toIdentity(principal: AuthenticatedPrincipal): CurrentContextIdentity {
  return {
    schoolUnitMembershipId: principal.schoolUnitMembershipId,
    userId: principal.userId,
    schoolUnitId: principal.schoolUnitId,
  };
}

function issue(
  code: SchoolAdministrationMemberImportIssue['code'],
  message: string,
): SchoolAdministrationMemberImportIssue {
  return { code, message };
}

export class SchoolAdministrationMemberImportService {
  constructor(
    private readonly repository: SchoolAdministrationMemberImportRepository,
    private readonly currentContextService: CurrentContextService,
  ) {}

  private async requireSchoolSystemAdmin(
    principal: AuthenticatedPrincipal,
  ): Promise<CurrentContext> {
    try {
      const context = await this.currentContextService.requireAnyActiveRoleForIdentity(
        toIdentity(principal),
        ['SCHOOL_SYSTEM_ADMIN'],
      );

      if (
        context.schoolUnit.id !== principal.schoolUnitId ||
        context.membership.id !== principal.schoolUnitMembershipId ||
        context.user.id !== principal.userId
      ) {
        throw new SchoolAdministrationForbiddenError();
      }

      return context;
    } catch (error) {
      if (
        error instanceof CurrentContextNotFoundError ||
        error instanceof CurrentContextRoleForbiddenError
      ) {
        throw new SchoolAdministrationForbiddenError();
      }

      throw error;
    }
  }

  private async analyze(
    context: CurrentContext,
    document: SchoolAdministrationMemberImportDocument,
  ): Promise<ImportAnalysis> {
    const parsed = await parseSchoolAdministrationMemberImport(document);

    if (parsed.issues.length > 0) {
      return {
        preview: {
          totalRows: parsed.rows.length,
          validRows: 0,
          invalidRows: parsed.rows.length,
          canImport: false,
          issues: parsed.issues,
          rows: parsed.rows,
        },
        resolvedRows: [],
      };
    }

    const snapshot = await this.repository.readWorkspace(context.schoolUnit.id);
    const activeRoleCodes = new Set(snapshot.assignableRoles.map((role) => role.code));
    const activeGroupByName = new Map(
      snapshot.subjectGroups
        .filter((group) => group.status === 'ACTIVE')
        .map((group) => [group.name.normalize('NFC').trim(), group] as const),
    );

    const emailCounts = new Map<string, number>();

    for (const row of parsed.rows) {
      if (row.email.length > 0) {
        emailCounts.set(row.email, (emailCounts.get(row.email) ?? 0) + 1);
      }
    }

    const candidateEmails = [...emailCounts.keys()];
    const existingEmails = new Set(
      candidateEmails.length === 0
        ? []
        : await this.repository.findExistingUserEmails(candidateEmails),
    );

    const previewRows: SchoolAdministrationMemberImportPreviewRow[] = [];
    const resolvedRows: ResolvedImportRow[] = [];

    for (const row of parsed.rows) {
      const rowIssues: SchoolAdministrationMemberImportIssue[] = [...row.issues];

      if (row.roleCodes.some((roleCode) => !activeRoleCodes.has(roleCode))) {
        rowIssues.push(
          issue(
            'ROLE_INVALID',
            'Vai trò trong file không còn khớp với danh mục vai trò ACTIVE của hệ thống.',
          ),
        );
      }

      if ((emailCounts.get(row.email) ?? 0) > 1) {
        rowIssues.push(
          issue('EMAIL_DUPLICATE', 'Email bị lặp trong chính file Excel đang import.'),
        );
      }

      if (existingEmails.has(row.email)) {
        rowIssues.push(
          issue('EMAIL_EXISTS', 'Email đã tồn tại trong hệ thống.'),
        );
      }

      let subjectGroupId: string | null = null;

      if (row.subjectGroupName.length > 0) {
        const group = activeGroupByName.get(row.subjectGroupName.normalize('NFC').trim());

        if (group === undefined) {
          rowIssues.push(
            issue(
              'SUBJECT_GROUP_NOT_FOUND',
              `Không tìm thấy tổ chuyên môn ACTIVE có tên chính xác "${row.subjectGroupName}".`,
            ),
          );
        } else {
          subjectGroupId = group.id;
        }
      }

      const previewRow: SchoolAdministrationMemberImportPreviewRow = {
        rowNumber: row.rowNumber,
        displayName: row.displayName,
        email: row.email,
        roleCodes: row.roleCodes,
        subjectGroupName: row.subjectGroupName,
        issues: rowIssues,
      };

      previewRows.push(previewRow);

      if (rowIssues.length === 0) {
        resolvedRows.push({
          parsed: row,
          subjectGroupId,
        });
      }
    }

    const invalidRows = previewRows.filter((row) => row.issues.length > 0).length;
    const validRows = previewRows.length - invalidRows;

    return {
      preview: {
        totalRows: previewRows.length,
        validRows,
        invalidRows,
        canImport: previewRows.length > 0 && invalidRows === 0,
        issues: [],
        rows: previewRows,
      },
      resolvedRows,
    };
  }

  async preview(
    principal: AuthenticatedPrincipal,
    document: SchoolAdministrationMemberImportDocument,
  ): Promise<SchoolAdministrationMemberImportPreview> {
    const context = await this.requireSchoolSystemAdmin(principal);
    const analysis = await this.analyze(context, document);

    return analysis.preview;
  }

  async confirm(
    principal: AuthenticatedPrincipal,
    document: SchoolAdministrationMemberImportDocument,
  ): Promise<SchoolAdministrationMemberImportConfirmResult> {
    const context = await this.requireSchoolSystemAdmin(principal);
    const analysis = await this.analyze(context, document);

    if (!analysis.preview.canImport) {
      throw new SchoolAdministrationValidationError(
        'File Excel còn lỗi. Hãy xem trước và sửa toàn bộ lỗi trước khi xác nhận import.',
      );
    }

    const credentials: Array<{
      readonly displayName: string;
      readonly email: string;
      readonly temporaryPassword: string;
    }> = [];
    const members: ImportSchoolAdministrationMemberInputRow[] = [];

    for (const resolved of analysis.resolvedRows) {
      const temporaryPassword = randomBytes(18).toString('base64url');
      const passwordHash = await hashPasswordWithScrypt(temporaryPassword);

      credentials.push({
        displayName: resolved.parsed.displayName,
        email: resolved.parsed.email,
        temporaryPassword,
      });

      members.push({
        email: resolved.parsed.email,
        displayName: resolved.parsed.displayName,
        passwordHash,
        roleCodes: resolved.parsed.roleCodes,
        subjectGroupId: resolved.subjectGroupId,
      });
    }

    const result = await this.repository.importMembers({
      schoolUnitId: context.schoolUnit.id,
      members,
    });

    switch (result.kind) {
      case 'IMPORTED':
        return {
          importedCount: members.length,
          credentials,
        };
      case 'EMAIL_EXISTS':
        throw new SchoolAdministrationConflictError(
          `Import bị hủy vì email đã tồn tại trong hệ thống: ${result.emails.join(', ')}.`,
        );
      case 'ROLE_CATALOG_INVALID':
        throw new SchoolAdministrationConflictError(
          'Import bị hủy vì danh mục vai trò hệ thống đã thay đổi.',
        );
      case 'SUBJECT_GROUP_NOT_FOUND':
        throw new SchoolAdministrationConflictError(
          'Import bị hủy vì tổ chuyên môn đã thay đổi hoặc không còn ACTIVE.',
        );
      case 'CONFLICT':
        throw new SchoolAdministrationConflictError(
          'Import bị hủy vì dữ liệu hệ thống thay đổi trong lúc xác nhận. Không có thành viên nào được tạo.',
        );
    }
  }
}
