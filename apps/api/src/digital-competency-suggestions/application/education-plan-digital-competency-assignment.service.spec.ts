import type { EducationPlanDigitalCompetencyAssignmentList } from '@teaching-plan-ai/contracts';

import type { AuthenticatedPrincipal } from '../../authentication/application/authenticated-principal';
import type { EducationPlanDigitalCompetencyAssignmentRepository } from './education-plan-digital-competency-assignment.repository-port';
import {
  EducationPlanDigitalCompetencyAssignmentService,
  EducationPlanDigitalCompetencyAssignmentsNotFoundError,
} from './education-plan-digital-competency-assignment.service';

const principal: AuthenticatedPrincipal = {
  sessionId: '10000000-0000-4000-8000-000000000001',
  userId: '10000000-0000-4000-8000-000000000002',
  schoolUnitMembershipId: '10000000-0000-4000-8000-000000000003',
  schoolUnitId: '10000000-0000-4000-8000-000000000004',
};

const planId = '20000000-0000-4000-8000-000000000001';

const listResult: EducationPlanDigitalCompetencyAssignmentList = {
  educationPlanId: planId,
  planRevision: 7,
  assignmentPlanRevision: 7,
  assignments: [],
};

function createHarness(): {
  readonly listActiveOwnedAssignments: jest.MockedFunction<
    EducationPlanDigitalCompetencyAssignmentRepository['listActiveOwnedAssignments']
  >;
  readonly service: EducationPlanDigitalCompetencyAssignmentService;
} {
  const listActiveOwnedAssignments: jest.MockedFunction<
    EducationPlanDigitalCompetencyAssignmentRepository['listActiveOwnedAssignments']
  > = jest.fn();

  const repository: EducationPlanDigitalCompetencyAssignmentRepository = {
    listActiveOwnedAssignments,
  };

  return {
    listActiveOwnedAssignments,
    service: new EducationPlanDigitalCompetencyAssignmentService(repository),
  };
}

describe('EducationPlanDigitalCompetencyAssignmentService', () => {
  it('fails closed for an invalid plan UUID before repository access', async () => {
    const harness = createHarness();

    await expect(harness.service.listActive(principal, 'not-a-uuid')).rejects.toBeInstanceOf(
      EducationPlanDigitalCompetencyAssignmentsNotFoundError,
    );

    expect(harness.listActiveOwnedAssignments).not.toHaveBeenCalled();
  });

  it('passes the exact SchoolUnit and owner membership scope to the repository', async () => {
    const harness = createHarness();

    harness.listActiveOwnedAssignments.mockResolvedValue(listResult);

    await expect(harness.service.listActive(principal, planId)).resolves.toEqual(listResult);

    expect(harness.listActiveOwnedAssignments).toHaveBeenCalledTimes(1);
    expect(harness.listActiveOwnedAssignments).toHaveBeenCalledWith({
      educationPlanId: planId,
      schoolUnitId: principal.schoolUnitId,
      ownerMembershipId: principal.schoolUnitMembershipId,
    });
  });

  it('maps an owner-scoped repository miss to not found', async () => {
    const harness = createHarness();

    harness.listActiveOwnedAssignments.mockResolvedValue(null);

    await expect(harness.service.listActive(principal, planId)).rejects.toBeInstanceOf(
      EducationPlanDigitalCompetencyAssignmentsNotFoundError,
    );
  });
});
