import type {
  EducationPlanConditions,
  EducationPlanDigitalCompetencySuggestionResult,
} from '@teaching-plan-ai/contracts';

export interface EducationPlanDigitalCompetencyOwnerScope {
  readonly id: string;
  readonly schoolUnitId: string;
  readonly ownerMembershipId: string;
}

export interface EducationPlanDigitalCompetencySource {
  readonly subjectName: string;
  readonly gradeLevel: number;

  readonly contentText: string | null;

  readonly conditions: EducationPlanConditions | null;
}

export interface EducationPlanDigitalCompetencyRetrievalInput {
  readonly subjectName: string;
  readonly gradeLevel: number;
  readonly contentText: string;
  readonly conditions: EducationPlanConditions;
}

export interface EducationPlanDigitalCompetencyRepository {
  readOwnedPlan(
    scope: EducationPlanDigitalCompetencyOwnerScope,
  ): Promise<EducationPlanDigitalCompetencySource | null>;

  retrieveCandidates(
    input: EducationPlanDigitalCompetencyRetrievalInput,
  ): Promise<EducationPlanDigitalCompetencySuggestionResult>;
}
