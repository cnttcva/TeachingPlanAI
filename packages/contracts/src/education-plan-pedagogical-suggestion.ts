import type {
  EducationPlanDigitalCompetencyComponentCandidate,
  EducationPlanDigitalCompetencyGradeBand,
  EducationPlanDigitalCompetencyProficiencyLevel,
} from './education-plan-digital-competency.js';

export type EducationPlanPedagogicalSuggestionStatus =
  'SUGGESTIONS_GENERATED' | 'INSUFFICIENT_BASIS';

export interface EducationPlanPedagogicalSuggestionDistributionTarget {
  readonly kind: 'PL3_DISTRIBUTION';
  readonly distributionIndex: number;
  readonly lessonNameSnapshot: string;
}

export type EducationPlanPedagogicalSuggestionTarget =
  EducationPlanPedagogicalSuggestionDistributionTarget;

export interface EducationPlanPedagogicalSuggestion {
  readonly candidate: EducationPlanDigitalCompetencyComponentCandidate;

  readonly digitalCompetencyComponentId?: string;

  readonly subjectRequirementRefs?: readonly string[];

  readonly suggestedTarget: EducationPlanPedagogicalSuggestionTarget | null;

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
