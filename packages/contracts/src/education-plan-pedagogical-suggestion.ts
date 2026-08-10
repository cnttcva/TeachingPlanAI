import type {
  EducationPlanDigitalCompetencyComponentCandidate,
  EducationPlanDigitalCompetencyGradeBand,
  EducationPlanDigitalCompetencyProficiencyLevel,
} from './education-plan-digital-competency.js';

export type EducationPlanPedagogicalSuggestionStatus =
  'SUGGESTIONS_GENERATED' | 'INSUFFICIENT_BASIS';

export interface EducationPlanPedagogicalSuggestion {
  readonly candidate: EducationPlanDigitalCompetencyComponentCandidate;

  readonly integrationSuggestion: string;

  readonly learningActivity: string;

  readonly studentDigitalAction: string;

  readonly productEvidence: string;

  readonly assessmentSuggestion: string;

  readonly rationale: string;
}

export interface EducationPlanPedagogicalSuggestionResult {
  readonly status: EducationPlanPedagogicalSuggestionStatus;

  readonly frameworkVersion: '1.0';

  readonly gradeBand: EducationPlanDigitalCompetencyGradeBand;

  readonly proficiencyLevel: EducationPlanDigitalCompetencyProficiencyLevel;

  readonly mappingRules: readonly string[];

  readonly suggestions: readonly EducationPlanPedagogicalSuggestion[];
}
