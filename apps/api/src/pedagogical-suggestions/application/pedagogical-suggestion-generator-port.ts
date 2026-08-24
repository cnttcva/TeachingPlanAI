import type {
  EducationPlanConditions,
  EducationPlanDigitalCompetencyComponentCandidate,
  EducationPlanPedagogicalSuggestionTarget,
} from '@teaching-plan-ai/contracts';

export interface PedagogicalSuggestionGeneratorOpportunityInput {
  readonly opportunityKey: string;

  readonly target: EducationPlanPedagogicalSuggestionTarget;

  readonly subjectRequirementRefs: readonly string[];

  readonly candidate: EducationPlanDigitalCompetencyComponentCandidate;
}

export interface PedagogicalSuggestionGeneratorInput {
  readonly subjectName: string;

  readonly gradeLevel: number;

  readonly conditions: EducationPlanConditions;

  readonly frameworkVersion: '1.0';

  readonly mappingRules: readonly string[];

  readonly opportunities: readonly PedagogicalSuggestionGeneratorOpportunityInput[];
}

export interface PedagogicalSuggestionGenerator {
  /**
   * Provider output intentionally enters the application layer as unknown.
   *
   * The application service validates correlation keys and the exact allowed
   * pedagogical fields. Lesson targets, competency identity, and YCCD provenance
   * are deterministic inputs and are never accepted from the AI provider.
   */
  generate(input: PedagogicalSuggestionGeneratorInput): Promise<unknown>;
}
