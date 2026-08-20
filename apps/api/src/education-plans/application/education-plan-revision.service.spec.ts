import type { AuthenticatedPrincipal } from '../../authentication/application/authenticated-principal';
import {
  CurrentContextRoleForbiddenError,
  type CurrentContextService,
} from '../../current-context/application/current-context.service';
import type { EducationPlanRevisionRepository } from './education-plan-revision.repository-port';
import {
  EducationPlanRevisionConflictError,
  EducationPlanRevisionForbiddenError,
  EducationPlanRevisionService,
  EducationPlanRevisionValidationError,
} from './education-plan-revision.service';

const principal: AuthenticatedPrincipal = {
  sessionId: '10000000-0000-4000-8000-000000000001',
  userId: '10000000-0000-4000-8000-000000000002',
  schoolUnitMembershipId: '10000000-0000-4000-8000-000000000003',
  schoolUnitId: '10000000-0000-4000-8000-000000000004',
};

const sourceEducationPlanId = '20000000-0000-4000-8000-000000000001';
const revisionRequestId = '30000000-0000-4000-8000-000000000001';
const now = new Date('2026-08-20T09:00:00.000Z');

const revisionRequest = {
  id: revisionRequestId,
  sourceEducationPlanId,
  sourcePlanRevision: 7,
  sourceFinalizedAt: '2026-08-20T08:00:00.000Z',
  subjectGroupId: '40000000-0000-4000-8000-000000000001',
  requesterMembershipId: principal.schoolUnitMembershipId,
  reason: 'Dieu chinh phan phoi tiet hoc.',
  status: 'PENDING',
  reviewerMembershipId: null,
  decisionNote: null,
  decidedAt: null,
  replacementEducationPlanId: null,
  revision: 1,
  createdAt: now.toISOString(),
  updatedAt: now.toISOString(),
} as const;

function createHarness() {
  const repository: EducationPlanRevisionRepository = {
    createRequest: jest.fn().mockResolvedValue({
      status: 'CREATED',
      request: revisionRequest,
    }),
    listOwnRequests: jest.fn().mockResolvedValue([revisionRequest]),
    listPendingRequests: jest.fn().mockResolvedValue([]),
    approve: jest.fn().mockResolvedValue({
      status: 'APPROVED',
      result: {
        request: {
          ...revisionRequest,
          status: 'APPROVED',
          reviewerMembershipId: principal.schoolUnitMembershipId,
          decidedAt: now.toISOString(),
          replacementEducationPlanId: '50000000-0000-4000-8000-000000000001',
          revision: 2,
        },
        replacementPlan: {
          id: '50000000-0000-4000-8000-000000000001',
          title: 'Ke hoach Tin hoc 7',
          academicYear: '2026-2027',
          subjectName: 'Tin hoc',
          gradeLevel: 7,
          status: 'DRAFT',
          previousPlanId: sourceEducationPlanId,
          planVersion: 2,
          revision: 1,
          createdAt: now.toISOString(),
          updatedAt: now.toISOString(),
          finalizedAt: null,
        },
      },
    }),
    reject: jest.fn().mockResolvedValue({
      status: 'REJECTED',
      result: {
        request: {
          ...revisionRequest,
          status: 'REJECTED',
          reviewerMembershipId: principal.schoolUnitMembershipId,
          decisionNote: 'Can neu ro ly do dieu chinh.',
          decidedAt: now.toISOString(),
          revision: 2,
        },
        replacementPlan: null,
      },
    }),
  };

  const requireAnyActiveRoleForIdentity = jest.fn().mockResolvedValue({});

  const currentContextService = {
    requireAnyActiveRoleForIdentity,
  } as unknown as CurrentContextService;

  return {
    repository,
    requireAnyActiveRoleForIdentity,
    service: new EducationPlanRevisionService(
      repository,
      currentContextService,
      () => now,
    ),
  };
}

describe('EducationPlanRevisionService', () => {
  it('creates an adjustment request only in authenticated owner scope', async () => {
    const harness = createHarness();

    await expect(
      harness.service.createRequest(principal, sourceEducationPlanId, {
        reason: '  Dieu chinh phan phoi tiet hoc.  ',
      }),
    ).resolves.toEqual(revisionRequest);

    expect(harness.repository.createRequest).toHaveBeenCalledWith({
      schoolUnitId: principal.schoolUnitId,
      requesterMembershipId: principal.schoolUnitMembershipId,
      sourceEducationPlanId,
      reason: 'Dieu chinh phan phoi tiet hoc.',
      createdAt: now,
    });

    expect(harness.requireAnyActiveRoleForIdentity).not.toHaveBeenCalled();
  });

  it('maps duplicate pending requests to a deterministic conflict', async () => {
    const harness = createHarness();

    jest.mocked(harness.repository.createRequest).mockResolvedValue({
      status: 'ALREADY_PENDING',
    });

    await expect(
      harness.service.createRequest(principal, sourceEducationPlanId, {
        reason: 'Dieu chinh.',
      }),
    ).rejects.toMatchObject({
      constructor: EducationPlanRevisionConflictError,
      reason: 'ALREADY_PENDING',
    });
  });

  it('requires active SUBJECT_GROUP_LEADER before reading the pending queue', async () => {
    const harness = createHarness();

    await expect(harness.service.listPendingRequests(principal)).resolves.toEqual([]);

    expect(harness.requireAnyActiveRoleForIdentity).toHaveBeenCalledWith(
      {
        schoolUnitMembershipId: principal.schoolUnitMembershipId,
        userId: principal.userId,
        schoolUnitId: principal.schoolUnitId,
      },
      ['SUBJECT_GROUP_LEADER'],
    );

    expect(harness.repository.listPendingRequests).toHaveBeenCalledWith({
      schoolUnitId: principal.schoolUnitId,
      actorMembershipId: principal.schoolUnitMembershipId,
    });
  });

  it('fails closed before queue access when the leader role is absent', async () => {
    const harness = createHarness();

    harness.requireAnyActiveRoleForIdentity.mockRejectedValue(
      new CurrentContextRoleForbiddenError(),
    );

    await expect(
      harness.service.listPendingRequests(principal),
    ).rejects.toBeInstanceOf(EducationPlanRevisionForbiddenError);

    expect(harness.repository.listPendingRequests).not.toHaveBeenCalled();
  });

  it('approves through authenticated reviewer scope after the role gate', async () => {
    const harness = createHarness();

    const result = await harness.service.decide(principal, revisionRequestId, {
      action: 'APPROVE',
      decisionNote: '  Dong y dieu chinh.  ',
    });

    expect(result.replacementPlan?.planVersion).toBe(2);

    expect(harness.repository.approve).toHaveBeenCalledWith({
      schoolUnitId: principal.schoolUnitId,
      reviewerMembershipId: principal.schoolUnitMembershipId,
      requestId: revisionRequestId,
      decisionNote: 'Dong y dieu chinh.',
      decidedAt: now,
    });

    expect(harness.repository.reject).not.toHaveBeenCalled();
  });

  it('requires a nonblank decision note for rejection before authorization', async () => {
    const harness = createHarness();

    await expect(
      harness.service.decide(principal, revisionRequestId, {
        action: 'REJECT',
      }),
    ).rejects.toBeInstanceOf(EducationPlanRevisionValidationError);

    expect(harness.requireAnyActiveRoleForIdentity).not.toHaveBeenCalled();
    expect(harness.repository.reject).not.toHaveBeenCalled();
  });
});
