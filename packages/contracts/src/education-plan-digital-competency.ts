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
export interface EducationPlanDigitalCompetencyLessonOpportunityTarget {
  readonly kind: 'PL3_DISTRIBUTION';
  readonly distributionIndex: number;
  readonly lessonNameSnapshot: string;
}

export interface EducationPlanDigitalCompetencyLessonOpportunity {
  readonly target: EducationPlanDigitalCompetencyLessonOpportunityTarget;
  readonly digitalCompetencyComponentId: string;
  readonly subjectRequirementRefs: readonly string[];
  readonly candidate: EducationPlanDigitalCompetencyComponentCandidate;
}

export type EducationPlanDigitalCompetencyLessonOpportunityResult =
  | {
      readonly status: 'CANDIDATES_FOUND';
      readonly planRevision: number;
      readonly frameworkVersion: '1.0';
      readonly gradeBand: EducationPlanDigitalCompetencyGradeBand;
      readonly proficiencyLevel: EducationPlanDigitalCompetencyProficiencyLevel;
      readonly mappingRules: readonly string[];
      readonly opportunities: readonly EducationPlanDigitalCompetencyLessonOpportunity[];
    }
  | {
      readonly status: 'NO_RELEVANT_OPPORTUNITY';
      readonly planRevision: number;
      readonly reason: 'NO_EXACT_YCCD_MATCH' | 'NO_DIGITAL_COMPETENCY_MATCH';
      readonly opportunities: readonly [];
    };
