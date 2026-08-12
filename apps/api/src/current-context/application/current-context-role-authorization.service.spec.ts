import type {
  CurrentContextIdentity,
  CurrentContextRepository,
} from './current-context.repository-port';
import { CurrentContextRoleForbiddenError, CurrentContextService } from './current-context.service';
import type { CurrentContext } from './current-context.types';

const identity: CurrentContextIdentity = {
  schoolUnitMembershipId: '10000000-0000-4000-8000-000000000001',
  userId: '10000000-0000-4000-8000-000000000002',
  schoolUnitId: '10000000-0000-4000-8000-000000000003',
};

const baseContext: CurrentContext = {
  schoolUnit: {
    id: identity.schoolUnitId,
    code: 'DEV',
    name: 'Trường học Development',
    status: 'ACTIVE',
  },
  user: {
    id: identity.userId,
    email: 'leader@example.test',
    displayName: 'Tổ trưởng Development',
    status: 'ACTIVE',
  },
  membership: {
    id: identity.schoolUnitMembershipId,
    status: 'ACTIVE',
    joinedAt: '2026-08-12T00:00:00.000Z',
  },
  roles: [],
};

function createHarness(roles: CurrentContext['roles']) {
  const findCurrentContextForIdentity = jest.fn().mockResolvedValue({
    ...baseContext,
    roles,
  });

  const repository: CurrentContextRepository = {
    findCurrentContextForIdentity,
  };

  return {
    service: new CurrentContextService(repository),
    findCurrentContextForIdentity,
  };
}

describe('CurrentContextService role authorization', () => {
  it('allows a principal with an active SUBJECT_GROUP_LEADER role', async () => {
    const harness = createHarness([
      {
        id: '20000000-0000-4000-8000-000000000001',
        code: 'SUBJECT_GROUP_LEADER',
        name: 'Tổ trưởng chuyên môn',
        status: 'ACTIVE',
      },
    ]);

    await expect(
      harness.service.requireAnyActiveRoleForIdentity(identity, [
        'SUBJECT_GROUP_LEADER',
        'SCHOOL_PRINCIPAL',
        'SCHOOL_VICE_PRINCIPAL',
      ]),
    ).resolves.toMatchObject({
      membership: {
        id: identity.schoolUnitMembershipId,
      },
    });

    expect(harness.findCurrentContextForIdentity).toHaveBeenCalledWith(identity);
  });

  it('rejects a TEACHER when the workflow requires a management role', async () => {
    const harness = createHarness([
      {
        id: '20000000-0000-4000-8000-000000000002',
        code: 'TEACHER',
        name: 'Giáo viên',
        status: 'ACTIVE',
      },
    ]);

    await expect(
      harness.service.requireAnyActiveRoleForIdentity(identity, [
        'SUBJECT_GROUP_LEADER',
        'SCHOOL_PRINCIPAL',
        'SCHOOL_VICE_PRINCIPAL',
      ]),
    ).rejects.toBeInstanceOf(CurrentContextRoleForbiddenError);
  });

  it('rejects a valid membership that currently has no active role', async () => {
    const harness = createHarness([]);

    await expect(
      harness.service.requireAnyActiveRoleForIdentity(identity, ['SUBJECT_GROUP_LEADER']),
    ).rejects.toBeInstanceOf(CurrentContextRoleForbiddenError);
  });

  it('fails closed when no required role code is configured', async () => {
    const harness = createHarness([
      {
        id: '20000000-0000-4000-8000-000000000003',
        code: 'SUBJECT_GROUP_LEADER',
        name: 'Tổ trưởng chuyên môn',
        status: 'ACTIVE',
      },
    ]);

    await expect(
      harness.service.requireAnyActiveRoleForIdentity(identity, []),
    ).rejects.toBeInstanceOf(CurrentContextRoleForbiddenError);

    expect(harness.findCurrentContextForIdentity).not.toHaveBeenCalled();
  });
});
