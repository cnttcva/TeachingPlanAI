import type { AuthenticatedPrincipal } from '../../authentication/application/authenticated-principal';
import {
  CurrentContextRoleForbiddenError,
  type CurrentContextService,
} from '../../current-context/application/current-context.service';
import type {
  AddSubjectGroupPlanSourceRepositoryResult,
  CreateSubjectGroupPlanRepositoryResult,
  SubjectGroupPlanRepository,
} from './subject-group-plan.repository-port';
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

const subjectGroupId = '20000000-0000-4000-8000-000000000001';

const subjectGroupPlanId = '30000000-0000-4000-8000-000000000001';

const educationPlanId = '40000000-0000-4000-8000-000000000001';

function createHarness(
  createResult: CreateSubjectGroupPlanRepositoryResult = {
    status: 'CREATED',
    plan: {
      id: subjectGroupPlanId,
      subjectGroupId,
      academicYear: '2026-2027',
      status: 'DRAFT',
      revision: 1,
      createdAt: '2026-08-12T10:00:00.000Z',
      updatedAt: '2026-08-12T10:00:00.000Z',
      finalizedAt: null,
    },
  },
  addResult: AddSubjectGroupPlanSourceRepositoryResult = {
    status: 'ADDED',
    source: {
      educationPlanId,
      sourceRevision: 7,
      sourceFinalizedAt: '2026-08-12T09:00:00.000Z',
    },
  },
) {
  const createDraft = jest
    .fn<
      ReturnType<SubjectGroupPlanRepository['createDraft']>,
      Parameters<SubjectGroupPlanRepository['createDraft']>
    >()
    .mockResolvedValue(createResult);

  const addSource = jest
    .fn<
      ReturnType<SubjectGroupPlanRepository['addSource']>,
      Parameters<SubjectGroupPlanRepository['addSource']>
    >()
    .mockResolvedValue(addResult);

  const readDetail = jest
    .fn<
      ReturnType<SubjectGroupPlanRepository['readDetail']>,
      Parameters<SubjectGroupPlanRepository['readDetail']>
    >()
    .mockResolvedValue(null);

  const repository: SubjectGroupPlanRepository = {
    createDraft,
    addSource,
    readDetail,
    readStructuredContent: jest.fn(),
    updateStructuredContent: jest.fn(),
  };

  const requireAnyActiveRoleForIdentity = jest.fn().mockResolvedValue({});

  const currentContextService = {
    requireAnyActiveRoleForIdentity,
  } as unknown as CurrentContextService;

  return {
    service: new SubjectGroupPlanService(repository, currentContextService),
    createDraft,
    addSource,
    requireAnyActiveRoleForIdentity,
  };
}

describe('SubjectGroupPlanService', () => {
  it('creates a DRAFT using only authenticated school and leader membership scope', async () => {
    const harness = createHarness();

    const result = await harness.service.createDraft(principal, subjectGroupId, '2026-2027');

    expect(result).toEqual(
      expect.objectContaining({
        id: subjectGroupPlanId,
        status: 'DRAFT',
      }),
    );

    expect(harness.requireAnyActiveRoleForIdentity).toHaveBeenCalledWith(
      {
        schoolUnitMembershipId: principal.schoolUnitMembershipId,
        userId: principal.userId,
        schoolUnitId: principal.schoolUnitId,
      },
      ['SUBJECT_GROUP_LEADER'],
    );

    expect(harness.createDraft).toHaveBeenCalledWith({
      schoolUnitId: principal.schoolUnitId,
      actorMembershipId: principal.schoolUnitMembershipId,
      subjectGroupId,
      academicYear: '2026-2027',
    });
  });

  it('fails closed before repository access when the active leader role is absent', async () => {
    const harness = createHarness();

    harness.requireAnyActiveRoleForIdentity.mockRejectedValue(
      new CurrentContextRoleForbiddenError(),
    );

    await expect(
      harness.service.createDraft(principal, subjectGroupId, '2026-2027'),
    ).rejects.toBeInstanceOf(SubjectGroupPlanForbiddenError);

    expect(harness.createDraft).not.toHaveBeenCalled();
  });

  it('maps duplicate group/year creation to conflict', async () => {
    const harness = createHarness({
      status: 'ALREADY_EXISTS',
    });

    await expect(
      harness.service.createDraft(principal, subjectGroupId, '2026-2027'),
    ).rejects.toMatchObject({
      reason: 'PLAN_ALREADY_EXISTS',
    });
  });

  it('adds a source using only plan id and education plan id from the request', async () => {
    const harness = createHarness();

    const source = await harness.service.addSource(principal, subjectGroupPlanId, educationPlanId);

    expect(source).toEqual({
      educationPlanId,
      sourceRevision: 7,
      sourceFinalizedAt: '2026-08-12T09:00:00.000Z',
    });

    expect(harness.addSource).toHaveBeenCalledWith({
      schoolUnitId: principal.schoolUnitId,
      actorMembershipId: principal.schoolUnitMembershipId,
      subjectGroupPlanId,
      educationPlanId,
    });
  });

  it('maps stale or cross-group PL III sources to a conflict', async () => {
    const harness = createHarness(undefined, {
      status: 'SOURCE_NOT_ELIGIBLE',
    });

    await expect(
      harness.service.addSource(principal, subjectGroupPlanId, educationPlanId),
    ).rejects.toMatchObject({
      reason: 'SOURCE_NOT_ELIGIBLE',
    });
  });

  it('rejects malformed identifiers and non-consecutive academic years before authorization', async () => {
    const harness = createHarness();

    await expect(
      harness.service.createDraft(principal, 'not-a-uuid', '2026-2027'),
    ).rejects.toBeInstanceOf(SubjectGroupPlanValidationError);

    await expect(
      harness.service.createDraft(principal, subjectGroupId, '2026-2028'),
    ).rejects.toBeInstanceOf(SubjectGroupPlanValidationError);

    await expect(
      harness.service.addSource(principal, 'not-a-uuid', educationPlanId),
    ).rejects.toBeInstanceOf(SubjectGroupPlanValidationError);

    expect(harness.requireAnyActiveRoleForIdentity).not.toHaveBeenCalled();

    expect(harness.createDraft).not.toHaveBeenCalled();
    expect(harness.addSource).not.toHaveBeenCalled();
  });
});
