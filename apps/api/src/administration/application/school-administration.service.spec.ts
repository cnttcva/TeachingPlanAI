import type { AuthenticatedPrincipal } from '../../authentication/application/authenticated-principal';
import {
  CurrentContextRoleForbiddenError,
  type CurrentContextService,
} from '../../current-context/application/current-context.service';
import type { CurrentContext } from '../../current-context/application/current-context.types';
import type { SchoolAdministrationRepository } from './school-administration.repository-port';
import {
  SchoolAdministrationForbiddenError,
  SchoolAdministrationService,
  SchoolAdministrationValidationError,
} from './school-administration.service';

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

function createHarness() {
  const repository: jest.Mocked<SchoolAdministrationRepository> = {
    readWorkspace: jest.fn().mockResolvedValue({
      assignableRoles: [],
      subjectGroups: [],
      members: [],
    }),
    createMember: jest.fn().mockResolvedValue({ kind: 'CREATED' }),
    updateMemberIdentity: jest.fn().mockResolvedValue({ kind: 'UPDATED' }),
    resetMemberPassword: jest.fn().mockResolvedValue({ kind: 'UPDATED' }),
    updateMembershipStatus: jest.fn().mockResolvedValue({ kind: 'UPDATED' }),
    replaceMemberRoles: jest.fn().mockResolvedValue({ kind: 'UPDATED' }),
    assignMemberSubjectGroup: jest.fn().mockResolvedValue({ kind: 'UPDATED' }),
    createSubjectGroup: jest.fn().mockResolvedValue({ kind: 'UPDATED' }),
    updateSubjectGroup: jest.fn().mockResolvedValue({ kind: 'UPDATED' }),
  };

  const requireAnyActiveRoleForIdentity = jest.fn().mockResolvedValue(context);

  const currentContextService = {
    requireAnyActiveRoleForIdentity,
  } as unknown as CurrentContextService;

  return {
    repository,
    requireAnyActiveRoleForIdentity,
    service: new SchoolAdministrationService(repository, currentContextService),
  };
}

describe('SchoolAdministrationService', () => {
  it('requires SCHOOL_SYSTEM_ADMIN and reads only the authenticated school scope', async () => {
    const harness = createHarness();

    await expect(harness.service.getWorkspace(principal)).resolves.toEqual({
      schoolUnit: {
        id: principal.schoolUnitId,
        code: 'DEV_SCHOOL',
        name: 'Trường phát triển',
      },
      assignableRoles: [],
      subjectGroups: [],
      members: [],
    });

    expect(harness.requireAnyActiveRoleForIdentity).toHaveBeenCalledWith(
      {
        schoolUnitMembershipId: principal.schoolUnitMembershipId,
        userId: principal.userId,
        schoolUnitId: principal.schoolUnitId,
      },
      ['SCHOOL_SYSTEM_ADMIN'],
    );
    expect(harness.repository.readWorkspace).toHaveBeenCalledWith(principal.schoolUnitId);
  });

  it('returns only ACTIVE subject-group options inside the authenticated school scope', async () => {
    const harness = createHarness();

    harness.repository.readWorkspace.mockResolvedValue({
      assignableRoles: [],
      subjectGroups: [
        {
          id: '30000000-0000-4000-8000-000000000001',
          name: 'Tổ Toán - Tin học',
          status: 'ACTIVE',
          revision: 1,
        },
        {
          id: '30000000-0000-4000-8000-000000000002',
          name: 'Tổ đã lưu trữ',
          status: 'ARCHIVED',
          revision: 2,
        },
      ],
      members: [],
    });

    await expect(harness.service.getSubjectGroupOptions(principal)).resolves.toEqual({
      subjectGroups: [
        {
          id: '30000000-0000-4000-8000-000000000001',
          name: 'Tổ Toán - Tin học',
        },
      ],
    });

    expect(harness.requireAnyActiveRoleForIdentity).toHaveBeenCalledWith(
      {
        schoolUnitMembershipId: principal.schoolUnitMembershipId,
        userId: principal.userId,
        schoolUnitId: principal.schoolUnitId,
      },
      [
        'SCHOOL_SYSTEM_ADMIN',
        'SCHOOL_PRINCIPAL',
        'SCHOOL_VICE_PRINCIPAL',
        'SUBJECT_GROUP_LEADER',
        'TEACHER',
      ],
    );
    expect(harness.repository.readWorkspace).toHaveBeenCalledWith(principal.schoolUnitId);
  });

  it('fails closed before reading subject-group options when no supported active role exists', async () => {
    const harness = createHarness();

    harness.requireAnyActiveRoleForIdentity.mockRejectedValue(
      new CurrentContextRoleForbiddenError(),
    );

    await expect(harness.service.getSubjectGroupOptions(principal)).rejects.toBeInstanceOf(
      SchoolAdministrationForbiddenError,
    );

    expect(harness.repository.readWorkspace).not.toHaveBeenCalled();
  });

  it('rejects a mismatched school context before reading subject-group options', async () => {
    const harness = createHarness();

    harness.requireAnyActiveRoleForIdentity.mockResolvedValue({
      ...context,
      schoolUnit: {
        ...context.schoolUnit,
        id: '40000000-0000-4000-8000-000000000001',
      },
    });

    await expect(harness.service.getSubjectGroupOptions(principal)).rejects.toBeInstanceOf(
      SchoolAdministrationForbiddenError,
    );

    expect(harness.repository.readWorkspace).not.toHaveBeenCalled();
  });

  it('fails closed before repository access when the active admin role is absent', async () => {
    const harness = createHarness();

    harness.requireAnyActiveRoleForIdentity.mockRejectedValue(
      new CurrentContextRoleForbiddenError(),
    );

    await expect(harness.service.getWorkspace(principal)).rejects.toBeInstanceOf(
      SchoolAdministrationForbiddenError,
    );

    expect(harness.repository.readWorkspace).not.toHaveBeenCalled();
  });

  it('never accepts SCHOOL_SYSTEM_ADMIN through assignable role input', async () => {
    const harness = createHarness();

    await expect(
      harness.service.replaceMemberRoles(
        principal,
        '20000000-0000-4000-8000-000000000001',
        {
          roleCodes: ['SCHOOL_SYSTEM_ADMIN'],
        },
      ),
    ).rejects.toBeInstanceOf(SchoolAdministrationValidationError);

    expect(harness.repository.replaceMemberRoles).not.toHaveBeenCalled();
  });

  it('blocks self-suspension of the authenticated school membership', async () => {
    const harness = createHarness();

    await expect(
      harness.service.updateMembershipStatus(
        principal,
        principal.schoolUnitMembershipId,
        {
          status: 'SUSPENDED',
          expectedRevision: 1,
        },
      ),
    ).rejects.toBeInstanceOf(SchoolAdministrationForbiddenError);

    expect(harness.repository.updateMembershipStatus).not.toHaveBeenCalled();
  });

  it('normalizes new member identity data and sends only authenticated school scope', async () => {
    const harness = createHarness();

    await harness.service.createMember(principal, {
      email: '  Teacher@Example.Test ',
      displayName: '  Giáo viên A  ',
      password: 'password-123',
      roleCodes: ['TEACHER'],
      subjectGroupId: null,
    });

    expect(harness.repository.createMember).toHaveBeenCalledTimes(1);

    const input = harness.repository.createMember.mock.calls[0]?.[0];

    expect(input).toEqual(
      expect.objectContaining({
        schoolUnitId: principal.schoolUnitId,
        email: 'teacher@example.test',
        displayName: 'Giáo viên A',
        roleCodes: ['TEACHER'],
        subjectGroupId: null,
      }),
    );
    expect(input?.passwordHash).toMatch(/^scrypt\$v=1\$N=131072\$r=8\$p=1\$/);
    expect(input?.passwordHash).not.toContain('password-123');
  });
  it('updates member identity only inside the authenticated school scope', async () => {
    const harness = createHarness();
    const membershipId = '20000000-0000-4000-8000-000000000001';

    await harness.service.updateMemberIdentity(principal, membershipId, {
      email: '  Teacher.Updated@Example.Test ',
      displayName: '  Teacher Updated  ',
      expectedUserRevision: 3,
    });

    expect(harness.repository.updateMemberIdentity).toHaveBeenCalledWith({
      schoolUnitId: principal.schoolUnitId,
      membershipId,
      email: 'teacher.updated@example.test',
      displayName: 'Teacher Updated',
      expectedUserRevision: 3,
    });
  });

  it('hashes an administrator reset password before repository access', async () => {
    const harness = createHarness();
    const membershipId = '20000000-0000-4000-8000-000000000001';

    await harness.service.resetMemberPassword(principal, membershipId, {
      newPassword: 'replacement-password-123',
      confirmPassword: 'replacement-password-123',
    });

    expect(harness.repository.resetMemberPassword).toHaveBeenCalledTimes(1);
    const input = harness.repository.resetMemberPassword.mock.calls[0]?.[0];

    expect(input).toEqual(
      expect.objectContaining({
        schoolUnitId: principal.schoolUnitId,
        membershipId,
      }),
    );
    expect(input?.passwordHash).toMatch(/^scrypt\$v=1\$N=131072\$r=8\$p=1\$/);
    expect(input?.passwordHash).not.toContain('replacement-password-123');
  });

  it('blocks administrator password reset of the current membership', async () => {
    const harness = createHarness();

    await expect(
      harness.service.resetMemberPassword(principal, principal.schoolUnitMembershipId, {
        newPassword: 'replacement-password-123',
        confirmPassword: 'replacement-password-123',
      }),
    ).rejects.toBeInstanceOf(SchoolAdministrationForbiddenError);

    expect(harness.repository.resetMemberPassword).not.toHaveBeenCalled();
  });

  it('accepts ENDED as the reversible archived membership state', async () => {
    const harness = createHarness();
    const membershipId = '20000000-0000-4000-8000-000000000001';

    await harness.service.updateMembershipStatus(principal, membershipId, {
      status: 'ENDED',
      expectedRevision: 4,
    });

    expect(harness.repository.updateMembershipStatus).toHaveBeenCalledWith({
      schoolUnitId: principal.schoolUnitId,
      membershipId,
      status: 'ENDED',
      expectedRevision: 4,
    });
  });
});