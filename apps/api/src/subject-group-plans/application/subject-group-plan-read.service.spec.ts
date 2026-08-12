import type { AuthenticatedPrincipal } from '../../authentication/application/authenticated-principal';
import {
  CurrentContextRoleForbiddenError,
  type CurrentContextService,
} from '../../current-context/application/current-context.service';
import type { SubjectGroupPlanRepository } from './subject-group-plan.repository-port';
import {
  SubjectGroupPlanForbiddenError,
  SubjectGroupPlanService,
  SubjectGroupPlanValidationError,
} from './subject-group-plan.service';

const principal: AuthenticatedPrincipal = {
  sessionId: '10000000-0000-4000-8000-000000000001',
  userId: '10000000-0000-4000-8000-000000000002',
  schoolUnitMembershipId: '10000000-0000-4000-8000-000000000003',
  schoolUnitId: '10000000-0000-4000-8000-000000000004',
};

const subjectGroupPlanId = '30000000-0000-4000-8000-000000000001';

const subjectGroupId = '20000000-0000-4000-8000-000000000001';

const educationPlanId = '40000000-0000-4000-8000-000000000001';

function createHarness(
  detail: Awaited<ReturnType<SubjectGroupPlanRepository['readDetail']>> | null = {
    id: subjectGroupPlanId,
    subjectGroupId,
    academicYear: '2026-2027',
    status: 'DRAFT',
    revision: 1,
    createdAt: '2026-08-12T10:00:00.000Z',
    updatedAt: '2026-08-12T10:00:00.000Z',
    finalizedAt: null,
    sources: [
      {
        educationPlanId,
        sourceRevision: 7,
        sourceFinalizedAt: '2026-08-12T09:00:00.000Z',
      },
    ],
  },
) {
  const readDetail = jest
    .fn<
      ReturnType<SubjectGroupPlanRepository['readDetail']>,
      Parameters<SubjectGroupPlanRepository['readDetail']>
    >()
    .mockResolvedValue(detail);

  const repository = {
    createDraft: jest.fn(),
    addSource: jest.fn(),
    readDetail,
  } as unknown as SubjectGroupPlanRepository;

  const requireAnyActiveRoleForIdentity = jest.fn().mockResolvedValue({});

  const currentContextService = {
    requireAnyActiveRoleForIdentity,
  } as unknown as CurrentContextService;

  return {
    service: new SubjectGroupPlanService(repository, currentContextService),
    readDetail,
    requireAnyActiveRoleForIdentity,
  };
}

describe('SubjectGroupPlanService readDetail', () => {
  it('requires active SUBJECT_GROUP_LEADER and forwards authenticated scope', async () => {
    const harness = createHarness();

    const detail = await harness.service.readDetail(principal, subjectGroupPlanId);

    expect(detail).toEqual(
      expect.objectContaining({
        id: subjectGroupPlanId,
        subjectGroupId,
        status: 'DRAFT',
      }),
    );

    expect(detail.sources).toEqual([
      {
        educationPlanId,
        sourceRevision: 7,
        sourceFinalizedAt: '2026-08-12T09:00:00.000Z',
      },
    ]);

    expect(harness.requireAnyActiveRoleForIdentity).toHaveBeenCalledWith(
      {
        schoolUnitMembershipId: principal.schoolUnitMembershipId,
        userId: principal.userId,
        schoolUnitId: principal.schoolUnitId,
      },
      ['SUBJECT_GROUP_LEADER'],
    );

    expect(harness.readDetail).toHaveBeenCalledWith({
      schoolUnitId: principal.schoolUnitId,
      actorMembershipId: principal.schoolUnitMembershipId,
      subjectGroupPlanId,
    });
  });

  it('fails closed when active leader role is absent', async () => {
    const harness = createHarness();

    harness.requireAnyActiveRoleForIdentity.mockRejectedValue(
      new CurrentContextRoleForbiddenError(),
    );

    await expect(harness.service.readDetail(principal, subjectGroupPlanId)).rejects.toBeInstanceOf(
      SubjectGroupPlanForbiddenError,
    );

    expect(harness.readDetail).not.toHaveBeenCalled();
  });

  it('fails closed when repository cannot expose the requested plan', async () => {
    const harness = createHarness(null);

    await expect(harness.service.readDetail(principal, subjectGroupPlanId)).rejects.toBeInstanceOf(
      SubjectGroupPlanForbiddenError,
    );
  });

  it('rejects malformed plan id before authorization', async () => {
    const harness = createHarness();

    await expect(harness.service.readDetail(principal, 'not-a-uuid')).rejects.toBeInstanceOf(
      SubjectGroupPlanValidationError,
    );

    expect(harness.requireAnyActiveRoleForIdentity).not.toHaveBeenCalled();

    expect(harness.readDetail).not.toHaveBeenCalled();
  });
});
