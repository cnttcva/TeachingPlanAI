import type { AuthenticatedPrincipal } from '../../authentication/application/authenticated-principal';
import {
  CurrentContextRoleForbiddenError,
  type CurrentContextService,
} from '../../current-context/application/current-context.service';
import type {
  SubjectGroupPlanResolutionRepository,
  SubjectGroupPlanResolutionRepositoryResult,
} from './subject-group-plan-resolution.repository-port';
import {
  SubjectGroupPlanResolutionConflictError,
  SubjectGroupPlanResolutionForbiddenError,
  SubjectGroupPlanResolutionService,
  SubjectGroupPlanResolutionValidationError,
} from './subject-group-plan-resolution.service';

const principal: AuthenticatedPrincipal = {
  sessionId: '10000000-0000-4000-8000-000000000001',
  userId: '10000000-0000-4000-8000-000000000002',
  schoolUnitMembershipId: '10000000-0000-4000-8000-000000000003',
  schoolUnitId: '10000000-0000-4000-8000-000000000004',
};

const subjectGroupPlanId = '20000000-0000-4000-8000-000000000001';

const selectedEducationPlanId = '30000000-0000-4000-8000-000000000001';

const resolution = {
  subjectGroupPlanId,
  subjectName: 'Tin học',
  gradeLevel: 6,
  selectedEducationPlanId,
  selectedSourceRevision: 7,
  selectedSourceFinalizedAt: '2026-08-12T09:00:00.000Z',
  resolvedAt: '2026-08-12T10:00:00.000Z',
  revision: 1,
} as const;

function createHarness(
  result: SubjectGroupPlanResolutionRepositoryResult = {
    status: 'RESOLVED',
    resolution,
  },
) {
  const resolve = jest
    .fn<
      ReturnType<SubjectGroupPlanResolutionRepository['resolve']>,
      Parameters<SubjectGroupPlanResolutionRepository['resolve']>
    >()
    .mockResolvedValue(result);

  const repository: SubjectGroupPlanResolutionRepository = {
    resolve,
  };

  const requireAnyActiveRoleForIdentity = jest.fn().mockResolvedValue({});

  const currentContextService = {
    requireAnyActiveRoleForIdentity,
  } as unknown as CurrentContextService;

  return {
    service: new SubjectGroupPlanResolutionService(repository, currentContextService),
    resolve,
    requireAnyActiveRoleForIdentity,
  };
}

describe('SubjectGroupPlanResolutionService', () => {
  it('resolves a conflict using normalized server-side scope', async () => {
    const harness = createHarness();

    await expect(
      harness.service.resolve(principal, subjectGroupPlanId, {
        subjectName: '  Tin học  ',
        gradeLevel: 6,
        selectedEducationPlanId,
      }),
    ).resolves.toEqual(resolution);

    expect(harness.resolve).toHaveBeenCalledWith({
      schoolUnitId: principal.schoolUnitId,
      actorMembershipId: principal.schoolUnitMembershipId,
      subjectGroupPlanId,
      subjectName: 'Tin học',
      gradeLevel: 6,
      selectedEducationPlanId,
    });
  });

  it('requires active SUBJECT_GROUP_LEADER before repository access', async () => {
    const harness = createHarness();

    harness.requireAnyActiveRoleForIdentity.mockRejectedValue(
      new CurrentContextRoleForbiddenError(),
    );

    await expect(
      harness.service.resolve(principal, subjectGroupPlanId, {
        subjectName: 'Tin học',
        gradeLevel: 6,
        selectedEducationPlanId,
      }),
    ).rejects.toBeInstanceOf(SubjectGroupPlanResolutionForbiddenError);

    expect(harness.resolve).not.toHaveBeenCalled();
  });

  it('rejects malformed plan id before authorization', async () => {
    const harness = createHarness();

    await expect(
      harness.service.resolve(principal, 'not-a-uuid', {
        subjectName: 'Tin học',
        gradeLevel: 6,
        selectedEducationPlanId,
      }),
    ).rejects.toBeInstanceOf(SubjectGroupPlanResolutionValidationError);

    expect(harness.requireAnyActiveRoleForIdentity).not.toHaveBeenCalled();
  });

  it('rejects invalid subject name and grade', async () => {
    const harness = createHarness();

    await expect(
      harness.service.resolve(principal, subjectGroupPlanId, {
        subjectName: '   ',
        gradeLevel: 0,
        selectedEducationPlanId,
      }),
    ).rejects.toBeInstanceOf(SubjectGroupPlanResolutionValidationError);

    expect(harness.resolve).not.toHaveBeenCalled();
  });

  it('maps PLAN_NOT_DRAFT to conflict', async () => {
    const harness = createHarness({
      status: 'PLAN_NOT_DRAFT',
    });

    await expect(
      harness.service.resolve(principal, subjectGroupPlanId, {
        subjectName: 'Tin học',
        gradeLevel: 6,
        selectedEducationPlanId,
      }),
    ).rejects.toMatchObject({
      reason: 'PLAN_NOT_DRAFT',
    });
  });

  it('maps non-conflict and source membership failures to conflict', async () => {
    const nonConflictHarness = createHarness({
      status: 'GROUP_NOT_CONFLICT',
    });

    await expect(
      nonConflictHarness.service.resolve(principal, subjectGroupPlanId, {
        subjectName: 'Tin học',
        gradeLevel: 6,
        selectedEducationPlanId,
      }),
    ).rejects.toMatchObject({
      reason: 'GROUP_NOT_CONFLICT',
    });

    const sourceHarness = createHarness({
      status: 'SELECTED_SOURCE_NOT_IN_GROUP',
    });

    await expect(
      sourceHarness.service.resolve(principal, subjectGroupPlanId, {
        subjectName: 'Tin học',
        gradeLevel: 6,
        selectedEducationPlanId,
      }),
    ).rejects.toBeInstanceOf(SubjectGroupPlanResolutionConflictError);
  });

  it('preserves offending source id for snapshot mismatch', async () => {
    const educationPlanId = '30000000-0000-4000-8000-000000000099';

    const harness = createHarness({
      status: 'SOURCE_SNAPSHOT_MISMATCH',
      educationPlanId,
    });

    await expect(
      harness.service.resolve(principal, subjectGroupPlanId, {
        subjectName: 'Tin học',
        gradeLevel: 6,
        selectedEducationPlanId,
      }),
    ).rejects.toMatchObject({
      reason: 'SOURCE_SNAPSHOT_MISMATCH',
      educationPlanId,
    });
  });
});
