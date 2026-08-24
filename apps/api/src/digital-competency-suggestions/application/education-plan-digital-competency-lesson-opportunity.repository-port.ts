import type {
  EducationPlanConditions,
  EducationPlanDigitalCompetencyComponentCandidate,
  EducationPlanDigitalCompetencyGradeBand,
  EducationPlanDigitalCompetencyProficiencyLevel,
} from '@teaching-plan-ai/contracts';

import type { EducationPlanDigitalCompetencyOwnerScope } from './education-plan-digital-competency.repository-port';

export interface EducationPlanDigitalCompetencyLessonOpportunitySource {
  readonly planRevision: number;
  readonly subjectName: string;
  readonly gradeLevel: number;
  readonly conditions: EducationPlanConditions | null;
  readonly distribution:
    | readonly {
        readonly lessonName: string;
      }[]
    | null;
}

export interface EducationPlanDigitalCompetencyRequirementContext {
  readonly requirementRef: string;
  readonly requirementText: string;
}

export interface EducationPlanDigitalCompetencyRequirementCandidate {
  readonly digitalCompetencyComponentId: string;
  readonly candidate: EducationPlanDigitalCompetencyComponentCandidate;
}

export interface EducationPlanDigitalCompetencyRequirementCandidateResult {
  readonly requirementRef: string;
  readonly candidates: readonly EducationPlanDigitalCompetencyRequirementCandidate[];
}

export interface EducationPlanDigitalCompetencyRequirementRetrievalResult {
  readonly frameworkVersion: '1.0';
  readonly gradeBand: EducationPlanDigitalCompetencyGradeBand;
  readonly proficiencyLevel: EducationPlanDigitalCompetencyProficiencyLevel;
  readonly mappingRules: readonly string[];
  readonly requirements: readonly EducationPlanDigitalCompetencyRequirementCandidateResult[];
}

export interface EducationPlanDigitalCompetencyLessonOpportunityRepository {
  readOwnedPlanForLessonOpportunities(
    scope: EducationPlanDigitalCompetencyOwnerScope,
  ): Promise<EducationPlanDigitalCompetencyLessonOpportunitySource | null>;

  retrieveRequirementCandidates(input: {
    readonly subjectName: string;
    readonly gradeLevel: number;
    readonly conditions: EducationPlanConditions;
    readonly requirements: readonly EducationPlanDigitalCompetencyRequirementContext[];
  }): Promise<EducationPlanDigitalCompetencyRequirementRetrievalResult>;
}
