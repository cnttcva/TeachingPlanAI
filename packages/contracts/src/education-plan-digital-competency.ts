export type EducationPlanDigitalCompetencySuggestionStatus =
  'CANDIDATES_FOUND' | 'INSUFFICIENT_BASIS';

export type EducationPlanDigitalCompetencyGradeBand = '6-7' | '8-9';

export type EducationPlanDigitalCompetencyProficiencyLevel = 'TC1' | 'TC2';

export interface EducationPlanDigitalCompetencyIndicatorCandidate {
  readonly code: string;
  readonly description: string;

  readonly gradeBand: EducationPlanDigitalCompetencyGradeBand;

  readonly proficiencyLevel: EducationPlanDigitalCompetencyProficiencyLevel;

  readonly sourceReference: string;
}

export interface EducationPlanDigitalCompetencyComponentCandidate {
  readonly domainCode: string;
  readonly domainName: string;

  readonly componentCode: string;
  readonly componentName: string;

  readonly score: number;

  readonly matchedKeywords: readonly string[];

  readonly subjectPriorityMatched: boolean;

  readonly matchedRequiredConditions: readonly string[];

  readonly requiredConditions: readonly string[];

  readonly exclusionCases: readonly string[];

  readonly suggestedEvidence: readonly string[];

  readonly representativeExample: string;

  readonly sourceReference: string;

  readonly indicators: readonly EducationPlanDigitalCompetencyIndicatorCandidate[];
}

export interface EducationPlanDigitalCompetencySuggestionResult {
  readonly status: EducationPlanDigitalCompetencySuggestionStatus;

  readonly frameworkVersion: '1.0';

  readonly gradeBand: EducationPlanDigitalCompetencyGradeBand;

  readonly proficiencyLevel: EducationPlanDigitalCompetencyProficiencyLevel;

  readonly mappingRules: readonly string[];

  readonly candidates: readonly EducationPlanDigitalCompetencyComponentCandidate[];
}
