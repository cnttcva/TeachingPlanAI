import type { EducationPlanDigitalCompetencyAssignmentList } from '@teaching-plan-ai/contracts';

import type { AuthenticatedPrincipal } from '../../authentication/application/authenticated-principal';
import type { EducationPlanDigitalCompetencyAssignmentRepository } from './education-plan-digital-competency-assignment.repository-port';

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export class EducationPlanDigitalCompetencyAssignmentsNotFoundError extends Error {
  constructor() {
    super('Education Plan was not found.');

    this.name = 'EducationPlanDigitalCompetencyAssignmentsNotFoundError';
  }
}

function validatePlanId(id: string): string {
  if (!uuidPattern.test(id)) {
    throw new EducationPlanDigitalCompetencyAssignmentsNotFoundError();
  }

  return id;
}

export class EducationPlanDigitalCompetencyAssignmentService {
  constructor(
    private readonly repository: EducationPlanDigitalCompetencyAssignmentRepository,
  ) {}

  async listActive(
    principal: AuthenticatedPrincipal,
    educationPlanId: string,
  ): Promise<EducationPlanDigitalCompetencyAssignmentList> {
    const result = await this.repository.listActiveOwnedAssignments({
      educationPlanId: validatePlanId(educationPlanId),
      schoolUnitId: principal.schoolUnitId,
      ownerMembershipId: principal.schoolUnitMembershipId,
    });

    if (result === null) {
      throw new EducationPlanDigitalCompetencyAssignmentsNotFoundError();
    }

    return result;
  }
}
