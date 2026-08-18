import ExcelJS from 'exceljs';

import type { AuthenticatedPrincipal } from '../../authentication/application/authenticated-principal';
import {
  CurrentContextRoleForbiddenError,
  type CurrentContextService,
} from '../../current-context/application/current-context.service';
import type { CurrentContext } from '../../current-context/application/current-context.types';
import type { SchoolAdministrationMemberImportRepository } from './school-administration-member-import.repository-port';
import {
  SchoolAdministrationForbiddenError,
} from './school-administration.service';
import { SchoolAdministrationMemberImportService } from './school-administration-member-import.service';

const principal: AuthenticatedPrincipal = {
  sessionId: '10000000-0000-4000-8000-000000000001',
  userId: '10000000-0000-4000-8000-000000000002',
  schoolUnitMembershipId: '10000000-0000-4000-8000-000000000003',
  schoolUnitId: '10000000-0000-4000-8000-000000000004',
};

const context: CurrentContext = {
  schoolUnit: {
    id: principal.schoolUnitId,
    code: 'DEV_SCHOOL',
    name: 'Trường phát triển',
    status: 'ACTIVE',
  },
  user: {
    id: principal.userId,
    email: 'admin@example.test',
    displayName: 'Admin',
    status: 'ACTIVE',
  },
  membership: {
    id: principal.schoolUnitMembershipId,
    status: 'ACTIVE',
    joinedAt: '2026-08-17T00:00:00.000Z',
  },
  roles: [
    {
      id: '10000000-0000-4000-8000-000000000005',
      code: 'SCHOOL_SYSTEM_ADMIN',
      name: 'Quản trị hệ thống nhà trường',
      status: 'ACTIVE',
    },
  ],
};

async function createWorkbook(rows: readonly (readonly string[])[]) {
  const workbook = new ExcelJS.Workbook();
  const worksheet = workbook.addWorksheet('THANH_VIEN');

  worksheet.addRow(['Họ và tên', 'Email', 'Vai trò', 'Tổ chuyên môn']);

  for (const row of rows) {
    worksheet.addRow([...row]);
  }

  const bytes = new Uint8Array(await workbook.xlsx.writeBuffer());

  return {
    fileName: 'thanh-vien.xlsx',
    mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    size: bytes.byteLength,
    bytes,
  };
}

function createHarness() {
  const repository: jest.Mocked<SchoolAdministrationMemberImportRepository> = {
    readWorkspace: jest.fn().mockResolvedValue({
      assignableRoles: [
        {
          id: '20000000-0000-4000-8000-000000000001',
          code: 'TEACHER',
          name: 'Giáo viên',
        },
        {
          id: '20000000-0000-4000-8000-000000000002',
          code: 'SUBJECT_GROUP_LEADER',
          name: 'Tổ trưởng chuyên môn',
        },
      ],
      subjectGroups: [
        {
          id: '30000000-0000-4000-8000-000000000001',
          name: 'Tổ Toán - Tin học',
          status: 'ACTIVE',
          revision: 1,
        },
      ],
      members: [],
    }),
    findExistingUserEmails: jest.fn().mockResolvedValue([]),
    importMembers: jest.fn().mockResolvedValue({ kind: 'IMPORTED' }),
  };

  const requireAnyActiveRoleForIdentity = jest.fn().mockResolvedValue(context);

  const currentContextService = {
    requireAnyActiveRoleForIdentity,
  } as unknown as CurrentContextService;

  return {
    repository,
    requireAnyActiveRoleForIdentity,
    service: new SchoolAdministrationMemberImportService(repository, currentContextService),
  };
}

describe('SchoolAdministrationMemberImportService', () => {
  it('requires SCHOOL_SYSTEM_ADMIN before reading import data', async () => {
    const harness = createHarness();

    harness.requireAnyActiveRoleForIdentity.mockRejectedValue(
      new CurrentContextRoleForbiddenError(),
    );

    const file = await createWorkbook([
      ['Giáo viên A', 'teacher@example.test', 'Giáo viên', 'Tổ Toán - Tin học'],
    ]);

    await expect(harness.service.preview(principal, file)).rejects.toBeInstanceOf(
      SchoolAdministrationForbiddenError,
    );

    expect(harness.repository.readWorkspace).not.toHaveBeenCalled();
  });

  it('previews a valid Excel row with exact role and active subject group mapping', async () => {
    const harness = createHarness();
    const file = await createWorkbook([
      ['  Giáo viên A  ', ' Teacher@Example.Test ', 'Giáo viên', 'Tổ Toán - Tin học'],
    ]);

    const preview = await harness.service.preview(principal, file);

    expect(preview).toEqual({
      totalRows: 1,
      validRows: 1,
      invalidRows: 0,
      canImport: true,
      issues: [],
      rows: [
        {
          rowNumber: 2,
          displayName: 'Giáo viên A',
          email: 'teacher@example.test',
          roleCodes: ['TEACHER'],
          subjectGroupName: 'Tổ Toán - Tin học',
          issues: [],
        },
      ],
    });

    expect(harness.repository.findExistingUserEmails).toHaveBeenCalledWith([
      'teacher@example.test',
    ]);
  });

  it('fails closed on duplicate or globally existing email during preview', async () => {
    const harness = createHarness();

    harness.repository.findExistingUserEmails.mockResolvedValue(['teacher@example.test']);

    const file = await createWorkbook([
      ['Giáo viên A', 'teacher@example.test', 'Giáo viên', 'Tổ Toán - Tin học'],
      ['Giáo viên B', 'teacher@example.test', 'Giáo viên', 'Tổ Toán - Tin học'],
    ]);

    const preview = await harness.service.preview(principal, file);

    expect(preview.canImport).toBe(false);
    expect(preview.invalidRows).toBe(2);
    expect(preview.rows[0]?.issues.map((value) => value.code)).toEqual(
      expect.arrayContaining(['EMAIL_DUPLICATE', 'EMAIL_EXISTS']),
    );
    expect(preview.rows[1]?.issues.map((value) => value.code)).toEqual(
      expect.arrayContaining(['EMAIL_DUPLICATE', 'EMAIL_EXISTS']),
    );
    expect(harness.repository.importMembers).not.toHaveBeenCalled();
  });

  it('generates one-time temporary passwords and submits one atomic import batch', async () => {
    const harness = createHarness();
    const file = await createWorkbook([
      ['Giáo viên A', 'teacher@example.test', 'Giáo viên', 'Tổ Toán - Tin học'],
    ]);

    const result = await harness.service.confirm(principal, file);

    expect(result.importedCount).toBe(1);
    expect(result.credentials).toHaveLength(1);
    expect(result.credentials[0]?.email).toBe('teacher@example.test');
    expect(result.credentials[0]?.temporaryPassword.length).toBeGreaterThanOrEqual(20);

    expect(harness.repository.importMembers).toHaveBeenCalledTimes(1);

    const input = harness.repository.importMembers.mock.calls[0]?.[0];
    const imported = input?.members[0];

    expect(input?.schoolUnitId).toBe(principal.schoolUnitId);
    expect(imported).toEqual(
      expect.objectContaining({
        email: 'teacher@example.test',
        displayName: 'Giáo viên A',
        roleCodes: ['TEACHER'],
        subjectGroupId: '30000000-0000-4000-8000-000000000001',
      }),
    );
    expect(imported?.passwordHash).toMatch(/^scrypt\$v=1\$N=131072\$r=8\$p=1\$/);
    expect(imported?.passwordHash).not.toContain(
      result.credentials[0]?.temporaryPassword ?? '',
    );
  });
});
