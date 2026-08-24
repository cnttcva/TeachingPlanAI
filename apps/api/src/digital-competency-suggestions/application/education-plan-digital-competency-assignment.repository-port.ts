import type { EducationPlanDigitalCompetencyAssignmentList } from '@teaching-plan-ai/contracts';

export interface EducationPlanDigitalCompetencyAssignmentOwnerScope {
  readonly educationPlanId: string;
  readonly schoolUnitId: string;
  readonly ownerMembershipId: string;
}

export interface EducationPlanDigitalCompetencyAssignmentRepository {
  listActiveOwnedAssignments(
    scope: EducationPlanDigitalCompetencyAssignmentOwnerScope,
  ): Promise<EducationPlanDigitalCompetencyAssignmentList | null>;
}
