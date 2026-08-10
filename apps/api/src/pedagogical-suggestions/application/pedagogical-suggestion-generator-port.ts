import type {
  EducationPlanConditions,
  EducationPlanDigitalCompetencyComponentCandidate,
} from '@teaching-plan-ai/contracts';

export interface PedagogicalSuggestionGeneratorInput {
  readonly subjectName: string;

  readonly gradeLevel: number;

  readonly contentText: string;

  readonly conditions: EducationPlanConditions;

  readonly frameworkVersion: '1.0';

  readonly mappingRules: readonly string[];

  readonly candidate: EducationPlanDigitalCompetencyComponentCandidate;
}

export interface PedagogicalSuggestionGenerator {
  /**
   * Provider output intentionally enters the application layer as unknown.
   *
   * The application service validates the exact allowed pedagogical fields.
   * Competency codes are never accepted from the AI provider.
   */
  generate(input: PedagogicalSuggestionGeneratorInput): Promise<unknown>;
}
