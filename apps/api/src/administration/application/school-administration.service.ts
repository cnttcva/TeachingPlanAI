import {
  schoolAdministrationAssignableRoleCodes,
  type SchoolAdministrationAssignableRoleCode,
  type SchoolAdministrationMembershipStatus,
  type SchoolAdministrationSubjectGroupOptions,
  type SchoolAdministrationSubjectGroupStatus,
  type SchoolAdministrationWorkspace,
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
import type {
  SchoolAdministrationMutationResult,
  SchoolAdministrationRepository,
} from './school-administration.repository-port';

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const assignableRoleCodeSet = new Set<string>(schoolAdministrationAssignableRoleCodes);

const subjectGroupOptionViewerRoleCodes = [
  'SCHOOL_SYSTEM_ADMIN',
  ...schoolAdministrationAssignableRoleCodes,
] as const;

export class SchoolAdministrationValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SchoolAdministrationValidationError';
  }
}

export class SchoolAdministrationForbiddenError extends Error {
  constructor(message = 'Không có quyền quản trị đơn vị trường học này.') {
    super(message);
    this.name = 'SchoolAdministrationForbiddenError';
  }
}

export class SchoolAdministrationNotFoundError extends Error {
  constructor(message = 'Không tìm thấy dữ liệu quản trị trong phạm vi trường hiện tại.') {
    super(message);
    this.name = 'SchoolAdministrationNotFoundError';
  }
}

export class SchoolAdministrationConflictError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SchoolAdministrationConflictError';
  }
}

function toIdentity(principal: AuthenticatedPrincipal): CurrentContextIdentity {
  return {
    schoolUnitMembershipId: principal.schoolUnitMembershipId,
    userId: principal.userId,
    schoolUnitId: principal.schoolUnitId,
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readTrimmedString(
  record: Record<string, unknown>,
  key: string,
  maximumLength: number,
): string {
  const value = record[key];

  if (typeof value !== 'string') {
    throw new SchoolAdministrationValidationError(`${key} phải là chuỗi.`);
  }

  const normalized = value.trim();

  if (normalized.length === 0 || normalized.length > maximumLength) {
    throw new SchoolAdministrationValidationError(
      `${key} phải có từ 1 đến ${maximumLength} ký tự.`,
    );
  }

  return normalized;
}

function readUuid(value: unknown, key: string): string {
  if (typeof value !== 'string' || !uuidPattern.test(value)) {
    throw new SchoolAdministrationValidationError(`${key} không phải UUID hợp lệ.`);
  }

  return value;
}

function readPositiveRevision(value: unknown): number {
  if (!Number.isInteger(value) || Number(value) < 1) {
    throw new SchoolAdministrationValidationError('expectedRevision phải là số nguyên dương.');
  }

  return Number(value);
}

function readRoleCodes(value: unknown): readonly SchoolAdministrationAssignableRoleCode[] {
  if (!Array.isArray(value) || value.length === 0) {
    throw new SchoolAdministrationValidationError('Phải chọn ít nhất một vai trò nghiệp vụ.');
  }

  const normalized = value.map((candidate) => {
    if (typeof candidate !== 'string' || !assignableRoleCodeSet.has(candidate)) {
      throw new SchoolAdministrationValidationError(
        'Vai trò không hợp lệ hoặc không được phép cấp qua chức năng quản trị trường.',
      );
    }

    return candidate as SchoolAdministrationAssignableRoleCode;
  });

  const unique = [...new Set(normalized)];

  if (unique.length !== normalized.length) {
    throw new SchoolAdministrationValidationError('Danh sách vai trò không được trùng lặp.');
  }

  return unique;
}

function readMembershipStatus(value: unknown): SchoolAdministrationMembershipStatus {
  if (value !== 'ACTIVE' && value !== 'SUSPENDED' && value !== 'ENDED') {
    throw new SchoolAdministrationValidationError(
      'Trạng thái thành viên chỉ được ACTIVE, SUSPENDED hoặc ENDED.',
    );
  }

  return value;
}
function readSubjectGroupStatus(value: unknown): SchoolAdministrationSubjectGroupStatus {
  if (value !== 'ACTIVE' && value !== 'ARCHIVED') {
    throw new SchoolAdministrationValidationError(
      'Trạng thái tổ chuyên môn chỉ được ACTIVE hoặc ARCHIVED.',
    );
  }

  return value;
}

function throwMutationFailure(result: SchoolAdministrationMutationResult): never {
  switch (result.kind) {
    case 'NOT_FOUND':
    case 'SUBJECT_GROUP_NOT_FOUND':
      throw new SchoolAdministrationNotFoundError();
    case 'STALE':
      throw new SchoolAdministrationConflictError(
        'Dữ liệu đã thay đổi ở phiên khác. Hãy tải lại trước khi cập nhật.',
      );
    case 'CONFLICT':
      throw new SchoolAdministrationConflictError(
        'Dữ liệu bị trùng hoặc xung đột với trạng thái hiện tại.',
      );
    case 'IDENTITY_SHARED':
      throw new SchoolAdministrationConflictError(
        'Danh tính người dùng đang được sử dụng ở đơn vị khác nên quản trị viên trường không được thay đổi thông tin đăng nhập toàn hệ thống.',
      );
    case 'ROLE_CATALOG_INVALID':
      throw new SchoolAdministrationConflictError(
        'Danh mục vai trò hệ thống không còn khớp với contract ADMIN-MVP.',
      );
    case 'UPDATED':
      throw new Error('Unexpected UPDATED result in failure handler.');
  }
}

export class SchoolAdministrationService {
  constructor(
    private readonly repository: SchoolAdministrationRepository,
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

  private async requireSubjectGroupOptionViewer(
    principal: AuthenticatedPrincipal,
  ): Promise<CurrentContext> {
    try {
      const context = await this.currentContextService.requireAnyActiveRoleForIdentity(
        toIdentity(principal),
        subjectGroupOptionViewerRoleCodes,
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

  private async buildWorkspace(context: CurrentContext): Promise<SchoolAdministrationWorkspace> {
    const snapshot = await this.repository.readWorkspace(context.schoolUnit.id);

    return {
      schoolUnit: {
        id: context.schoolUnit.id,
        code: context.schoolUnit.code,
        name: context.schoolUnit.name,
      },
      assignableRoles: snapshot.assignableRoles,
      subjectGroups: snapshot.subjectGroups,
      members: snapshot.members,
    };
  }

  async getWorkspace(principal: AuthenticatedPrincipal): Promise<SchoolAdministrationWorkspace> {
    const context = await this.requireSchoolSystemAdmin(principal);

    return this.buildWorkspace(context);
  }

  async getSubjectGroupOptions(
    principal: AuthenticatedPrincipal,
  ): Promise<SchoolAdministrationSubjectGroupOptions> {
    const context = await this.requireSubjectGroupOptionViewer(principal);
    const snapshot = await this.repository.readWorkspace(context.schoolUnit.id);

    return {
      subjectGroups: snapshot.subjectGroups
        .filter((group) => group.status === 'ACTIVE')
        .map((group) => ({
          id: group.id,
          name: group.name,
        })),
    };
  }

  async createMember(
    principal: AuthenticatedPrincipal,
    request: unknown,
  ): Promise<SchoolAdministrationWorkspace> {
    const context = await this.requireSchoolSystemAdmin(principal);

    if (!isRecord(request)) {
      throw new SchoolAdministrationValidationError('Payload tạo tài khoản không hợp lệ.');
    }

    const email = readTrimmedString(request, 'email', 320).toLowerCase();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new SchoolAdministrationValidationError('Email không hợp lệ.');
    }

    const displayName = readTrimmedString(request, 'displayName', 255);
    const rawPassword = request['password'];

    if (typeof rawPassword !== 'string') {
      throw new SchoolAdministrationValidationError('password phải là chuỗi.');
    }

    const password = rawPassword;
    const passwordBytes = Buffer.byteLength(password, 'utf8');

    if (passwordBytes < 8 || passwordBytes > 1_024) {
      throw new SchoolAdministrationValidationError(
        'Mật khẩu phải có từ 8 đến 1024 byte UTF-8.',
      );
    }

    const roleCodes = readRoleCodes(request['roleCodes']);
    const rawSubjectGroupId = request['subjectGroupId'];
    const subjectGroupId =
      rawSubjectGroupId === undefined || rawSubjectGroupId === null
        ? null
        : readUuid(rawSubjectGroupId, 'subjectGroupId');

    const passwordHash = await hashPasswordWithScrypt(password);

    const result = await this.repository.createMember({
      schoolUnitId: context.schoolUnit.id,
      email,
      displayName,
      passwordHash,
      roleCodes,
      subjectGroupId,
    });

    switch (result.kind) {
      case 'CREATED':
        return this.buildWorkspace(context);
      case 'EMAIL_EXISTS':
        throw new SchoolAdministrationConflictError(
          'Email này đã tồn tại trong hệ thống.',
        );
      case 'ROLE_CATALOG_INVALID':
        throw new SchoolAdministrationConflictError(
          'Danh mục vai trò hệ thống không còn khớp với contract ADMIN-MVP.',
        );
      case 'SUBJECT_GROUP_NOT_FOUND':
        throw new SchoolAdministrationNotFoundError('Không tìm thấy tổ chuyên môn đang hoạt động.');
    }
  }

  async updateMemberIdentity(
    principal: AuthenticatedPrincipal,
    membershipId: string,
    request: unknown,
  ): Promise<SchoolAdministrationWorkspace> {
    const context = await this.requireSchoolSystemAdmin(principal);
    const validatedMembershipId = readUuid(membershipId, 'membershipId');

    if (!isRecord(request)) {
      throw new SchoolAdministrationValidationError('Payload thông tin tài khoản không hợp lệ.');
    }

    const email = readTrimmedString(request, 'email', 320).toLowerCase();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new SchoolAdministrationValidationError('Email không hợp lệ.');
    }

    const displayName = readTrimmedString(request, 'displayName', 255);
    const expectedUserRevision = readPositiveRevision(request['expectedUserRevision']);

    const result = await this.repository.updateMemberIdentity({
      schoolUnitId: context.schoolUnit.id,
      membershipId: validatedMembershipId,
      email,
      displayName,
      expectedUserRevision,
    });

    if (result.kind !== 'UPDATED') {
      throwMutationFailure(result);
    }

    return this.buildWorkspace(context);
  }

  async resetMemberPassword(
    principal: AuthenticatedPrincipal,
    membershipId: string,
    request: unknown,
  ): Promise<SchoolAdministrationWorkspace> {
    const context = await this.requireSchoolSystemAdmin(principal);
    const validatedMembershipId = readUuid(membershipId, 'membershipId');

    if (validatedMembershipId === principal.schoolUnitMembershipId) {
      throw new SchoolAdministrationForbiddenError(
        'Quản trị viên đang đăng nhập phải đổi mật khẩu cá nhân tại trang Tài khoản, không đặt lại mật khẩu của chính mình tại màn hình quản trị.',
      );
    }

    if (!isRecord(request)) {
      throw new SchoolAdministrationValidationError('Payload đặt lại mật khẩu không hợp lệ.');
    }

    const newPassword = request['newPassword'];
    const confirmPassword = request['confirmPassword'];

    if (typeof newPassword !== 'string' || typeof confirmPassword !== 'string') {
      throw new SchoolAdministrationValidationError(
        'Mật khẩu mới và xác nhận mật khẩu phải là chuỗi.',
      );
    }

    const passwordBytes = Buffer.byteLength(newPassword, 'utf8');

    if (passwordBytes < 8 || passwordBytes > 1_024) {
      throw new SchoolAdministrationValidationError(
        'Mật khẩu mới phải có từ 8 đến 1024 byte UTF-8.',
      );
    }

    if (newPassword !== confirmPassword) {
      throw new SchoolAdministrationValidationError('Xác nhận mật khẩu mới không khớp.');
    }

    const passwordHash = await hashPasswordWithScrypt(newPassword);
    const result = await this.repository.resetMemberPassword({
      schoolUnitId: context.schoolUnit.id,
      membershipId: validatedMembershipId,
      passwordHash,
    });

    if (result.kind !== 'UPDATED') {
      throwMutationFailure(result);
    }

    return this.buildWorkspace(context);
  }

  async updateMembershipStatus(
    principal: AuthenticatedPrincipal,
    membershipId: string,
    request: unknown,
  ): Promise<SchoolAdministrationWorkspace> {
    const context = await this.requireSchoolSystemAdmin(principal);
    const validatedMembershipId = readUuid(membershipId, 'membershipId');

    if (validatedMembershipId === principal.schoolUnitMembershipId) {
      throw new SchoolAdministrationForbiddenError(
        'Quản trị viên không được tự khóa membership đang dùng để đăng nhập.',
      );
    }

    if (!isRecord(request)) {
      throw new SchoolAdministrationValidationError('Payload trạng thái membership không hợp lệ.');
    }

    const status = readMembershipStatus(request['status']);
    const expectedRevision = readPositiveRevision(request['expectedRevision']);

    const result = await this.repository.updateMembershipStatus({
      schoolUnitId: context.schoolUnit.id,
      membershipId: validatedMembershipId,
      status,
      expectedRevision,
    });

    if (result.kind !== 'UPDATED') {
      throwMutationFailure(result);
    }

    return this.buildWorkspace(context);
  }

  async replaceMemberRoles(
    principal: AuthenticatedPrincipal,
    membershipId: string,
    request: unknown,
  ): Promise<SchoolAdministrationWorkspace> {
    const context = await this.requireSchoolSystemAdmin(principal);
    const validatedMembershipId = readUuid(membershipId, 'membershipId');

    if (!isRecord(request)) {
      throw new SchoolAdministrationValidationError('Payload vai trò không hợp lệ.');
    }

    const roleCodes = readRoleCodes(request['roleCodes']);

    const result = await this.repository.replaceMemberRoles({
      schoolUnitId: context.schoolUnit.id,
      membershipId: validatedMembershipId,
      roleCodes,
    });

    if (result.kind !== 'UPDATED') {
      throwMutationFailure(result);
    }

    return this.buildWorkspace(context);
  }

  async assignMemberSubjectGroup(
    principal: AuthenticatedPrincipal,
    membershipId: string,
    request: unknown,
  ): Promise<SchoolAdministrationWorkspace> {
    const context = await this.requireSchoolSystemAdmin(principal);
    const validatedMembershipId = readUuid(membershipId, 'membershipId');

    if (!isRecord(request)) {
      throw new SchoolAdministrationValidationError('Payload tổ chuyên môn không hợp lệ.');
    }

    const rawSubjectGroupId = request['subjectGroupId'];
    const subjectGroupId =
      rawSubjectGroupId === null
        ? null
        : readUuid(rawSubjectGroupId, 'subjectGroupId');

    const result = await this.repository.assignMemberSubjectGroup({
      schoolUnitId: context.schoolUnit.id,
      membershipId: validatedMembershipId,
      subjectGroupId,
    });

    if (result.kind !== 'UPDATED') {
      throwMutationFailure(result);
    }

    return this.buildWorkspace(context);
  }

  async createSubjectGroup(
    principal: AuthenticatedPrincipal,
    request: unknown,
  ): Promise<SchoolAdministrationWorkspace> {
    const context = await this.requireSchoolSystemAdmin(principal);

    if (!isRecord(request)) {
      throw new SchoolAdministrationValidationError('Payload tạo tổ chuyên môn không hợp lệ.');
    }

    const name = readTrimmedString(request, 'name', 240);

    const result = await this.repository.createSubjectGroup({
      schoolUnitId: context.schoolUnit.id,
      name,
    });

    if (result.kind !== 'UPDATED') {
      throwMutationFailure(result);
    }

    return this.buildWorkspace(context);
  }

  async updateSubjectGroup(
    principal: AuthenticatedPrincipal,
    subjectGroupId: string,
    request: unknown,
  ): Promise<SchoolAdministrationWorkspace> {
    const context = await this.requireSchoolSystemAdmin(principal);
    const validatedSubjectGroupId = readUuid(subjectGroupId, 'subjectGroupId');

    if (!isRecord(request)) {
      throw new SchoolAdministrationValidationError('Payload cập nhật tổ chuyên môn không hợp lệ.');
    }

    const expectedRevision = readPositiveRevision(request['expectedRevision']);
    const rawName = request['name'];
    const rawStatus = request['status'];

    if (rawName === undefined && rawStatus === undefined) {
      throw new SchoolAdministrationValidationError(
        'Phải cung cấp ít nhất name hoặc status để cập nhật.',
      );
    }

    const name =
      rawName === undefined ? undefined : readTrimmedString(request, 'name', 240);
    const status =
      rawStatus === undefined ? undefined : readSubjectGroupStatus(rawStatus);

    const result = await this.repository.updateSubjectGroup({
      schoolUnitId: context.schoolUnit.id,
      subjectGroupId: validatedSubjectGroupId,
      expectedRevision,
      ...(name === undefined ? {} : { name }),
      ...(status === undefined ? {} : { status }),
    });

    if (result.kind !== 'UPDATED') {
      throwMutationFailure(result);
    }

    return this.buildWorkspace(context);
  }
}