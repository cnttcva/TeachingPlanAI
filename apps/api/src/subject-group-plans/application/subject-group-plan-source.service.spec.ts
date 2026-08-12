import type { AuthenticatedPrincipal } from '../../authentication/application/authenticated-principal';
import {
  CurrentContextRoleForbiddenError,
  type CurrentContextService,
} from '../../current-context/application/current-context.service';
import type { SubjectGroupPlanSourceRepository } from './subject-group-plan-source.repository-port';
import {
  SubjectGroupPlanSourceForbiddenError,
  SubjectGroupPlanSourceService,
  SubjectGroupPlanSourceValidationError,
} from './subject-group-plan-source.service';

const principal: AuthenticatedPrincipal = {
  sessionId: '10000000-0000-4000-8000-000000000001',
  userId: '10000000-0000-4000-8000-000000000002',
  schoolUnitMembershipId: '10000000-0000-4000-8000-000000000003',
  schoolUnitId: '10000000-0000-4000-8000-000000000004',
};

const subjectGroupId = '20000000-0000-4000-8000-000000000001';

function createHarness(
  repositoryResult: Awaited<
    ReturnType<SubjectGroupPlanSourceRepository['listFinalizedCandidates']>
  > = [],
) {
  const listFinalizedCandidates = jest
    .fn<
      ReturnType<SubjectGroupPlanSourceRepository['listFinalizedCandidates']>,
      Parameters<SubjectGroupPlanSourceRepository['listFinalizedCandidates']>
    >()
    .mockResolvedValue(repositoryResult);

  const readWorkspaceContext = jest
    .fn<
      ReturnType<SubjectGroupPlanSourceRepository['readWorkspaceContext']>,
      Parameters<SubjectGroupPlanSourceRepository['readWorkspaceContext']>
    >()
    .mockResolvedValue(null);

  const repository: SubjectGroupPlanSourceRepository = {
    listFinalizedCandidates,
    readWorkspaceContext,
  };

  const requireAnyActiveRoleForIdentity = jest.fn().mockResolvedValue({});

  const currentContextService = {
    requireAnyActiveRoleForIdentity,
  } as unknown as CurrentContextService;

  return {
    service: new SubjectGroupPlanSourceService(repository, currentContextService),
    listFinalizedCandidates,
    readWorkspaceContext,
    requireAnyActiveRoleForIdentity,
  };
}

describe('SubjectGroupPlanSourceService', () => {
  it('requires SUBJECT_GROUP_LEADER and forwards only authenticated school/group scope', async () => {
    const candidate = {
      educationPlanId: '30000000-0000-4000-8000-000000000001',
      title: 'Kế hoạch Tin học 6',
      academicYear: '2026-2027',
      subjectName: 'Tin học',
      gradeLevel: 6,
      teacherName: 'Giáo viên A',
      sourceRevision: 5,
      sourceFinalizedAt: '2026-08-12T08:00:00.000Z',
    } as const;

    const harness = createHarness([candidate]);

    await expect(
      harness.service.listFinalizedCandidates(principal, subjectGroupId, '2026-2027'),
    ).resolves.toEqual([candidate]);

    expect(harness.requireAnyActiveRoleForIdentity).toHaveBeenCalledWith(
      {
        schoolUnitMembershipId: principal.schoolUnitMembershipId,
        userId: principal.userId,
        schoolUnitId: principal.schoolUnitId,
      },
      ['SUBJECT_GROUP_LEADER'],
    );

    expect(harness.listFinalizedCandidates).toHaveBeenCalledWith({
      schoolUnitId: principal.schoolUnitId,
      actorMembershipId: principal.schoolUnitMembershipId,
      subjectGroupId,
      academicYear: '2026-2027',
    });
  });

  it('fails closed when the active role requirement is not satisfied', async () => {
    const harness = createHarness();

    harness.requireAnyActiveRoleForIdentity.mockRejectedValue(
      new CurrentContextRoleForbiddenError(),
    );

    await expect(
      harness.service.listFinalizedCandidates(principal, subjectGroupId, '2026-2027'),
    ).rejects.toBeInstanceOf(SubjectGroupPlanSourceForbiddenError);

    expect(harness.listFinalizedCandidates).not.toHaveBeenCalled();
  });

  it('fails closed when the requested group is not an active group of the actor', async () => {
    const harness = createHarness(null);

    await expect(
      harness.service.listFinalizedCandidates(principal, subjectGroupId, '2026-2027'),
    ).rejects.toBeInstanceOf(SubjectGroupPlanSourceForbiddenError);
  });

  it('rejects malformed group id or academic year before authorization', async () => {
    const harness = createHarness();

    await expect(
      harness.service.listFinalizedCandidates(principal, 'not-a-uuid', '2026-2027'),
    ).rejects.toBeInstanceOf(SubjectGroupPlanSourceValidationError);

    await expect(
      harness.service.listFinalizedCandidates(principal, subjectGroupId, '2026-2028'),
    ).rejects.toBeInstanceOf(SubjectGroupPlanSourceValidationError);

    expect(harness.requireAnyActiveRoleForIdentity).not.toHaveBeenCalled();
    expect(harness.listFinalizedCandidates).not.toHaveBeenCalled();
  });
});
