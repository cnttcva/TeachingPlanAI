import type {
  EducationPlanConditions,
  EducationPlanDigitalCompetencySuggestionResult,
  EducationPlanPedagogicalSuggestion,
  EducationPlanPedagogicalSuggestionResult,
} from '@teaching-plan-ai/contracts';

import type {
  PedagogicalSuggestionGenerator,
  PedagogicalSuggestionGeneratorInput,
} from './pedagogical-suggestion-generator-port';

type UnknownRecord = Record<string, unknown>;

interface GeneratedPedagogicalContent {
  readonly integrationSuggestion: string;
  readonly learningActivity: string;
  readonly studentDigitalAction: string;
  readonly productEvidence: string;
  readonly assessmentSuggestion: string;
  readonly rationale: string;
}

export interface EducationPlanPedagogicalSuggestionInput {
  readonly subjectName: string;

  readonly gradeLevel: number;

  readonly contentText: string;

  readonly conditions: EducationPlanConditions;

  readonly retrievalResult: EducationPlanDigitalCompetencySuggestionResult;
}

export class EducationPlanPedagogicalSuggestionGenerationInvalidError extends Error {
  constructor() {
    super('AI pedagogical suggestion output is invalid.');

    this.name = 'EducationPlanPedagogicalSuggestionGenerationInvalidError';
  }
}

export class EducationPlanPedagogicalSuggestionContextInvalidError extends Error {
  constructor() {
    super('Digital Competency retrieval context is invalid for pedagogical suggestion generation.');

    this.name = 'EducationPlanPedagogicalSuggestionContextInvalidError';
  }
}

const generatedPedagogicalKeys = [
  'assessmentSuggestion',
  'integrationSuggestion',
  'learningActivity',
  'productEvidence',
  'rationale',
  'studentDigitalAction',
] as const;

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readGeneratedText(value: unknown): string {
  if (typeof value !== 'string') {
    throw new EducationPlanPedagogicalSuggestionGenerationInvalidError();
  }

  const normalized = value.trim();

  if (normalized.length === 0 || normalized.length > 4000) {
    throw new EducationPlanPedagogicalSuggestionGenerationInvalidError();
  }

  return normalized;
}

function parseGeneratedPedagogicalContent(value: unknown): GeneratedPedagogicalContent {
  if (!isRecord(value)) {
    throw new EducationPlanPedagogicalSuggestionGenerationInvalidError();
  }

  const actualKeys = Object.keys(value).sort();

  if (
    actualKeys.length !== generatedPedagogicalKeys.length ||
    actualKeys.some((key, index) => key !== generatedPedagogicalKeys[index])
  ) {
    throw new EducationPlanPedagogicalSuggestionGenerationInvalidError();
  }

  return {
    integrationSuggestion: readGeneratedText(value['integrationSuggestion']),

    learningActivity: readGeneratedText(value['learningActivity']),

    studentDigitalAction: readGeneratedText(value['studentDigitalAction']),

    productEvidence: readGeneratedText(value['productEvidence']),

    assessmentSuggestion: readGeneratedText(value['assessmentSuggestion']),

    rationale: readGeneratedText(value['rationale']),
  };
}

function validateRetrievalContext(
  input: EducationPlanPedagogicalSuggestionInput,
): EducationPlanDigitalCompetencySuggestionResult {
  const retrievalResult = input.retrievalResult;

  const expectedGradeBand =
    input.gradeLevel >= 6 && input.gradeLevel <= 7
      ? '6-7'
      : input.gradeLevel >= 8 && input.gradeLevel <= 9
        ? '8-9'
        : null;

  const expectedProficiencyLevel =
    expectedGradeBand === '6-7' ? 'TC1' : expectedGradeBand === '8-9' ? 'TC2' : null;

  if (
    expectedGradeBand === null ||
    expectedProficiencyLevel === null ||
    retrievalResult.gradeBand !== expectedGradeBand ||
    retrievalResult.proficiencyLevel !== expectedProficiencyLevel
  ) {
    throw new EducationPlanPedagogicalSuggestionContextInvalidError();
  }

  if (retrievalResult.status === 'INSUFFICIENT_BASIS' && retrievalResult.candidates.length !== 0) {
    throw new EducationPlanPedagogicalSuggestionContextInvalidError();
  }

  if (retrievalResult.status === 'CANDIDATES_FOUND' && retrievalResult.candidates.length === 0) {
    throw new EducationPlanPedagogicalSuggestionContextInvalidError();
  }

  return retrievalResult;
}

export class EducationPlanPedagogicalSuggestionService {
  constructor(private readonly generator: PedagogicalSuggestionGenerator) {}

  async generate(
    input: EducationPlanPedagogicalSuggestionInput,
  ): Promise<EducationPlanPedagogicalSuggestionResult> {
    const retrievalResult = validateRetrievalContext(input);

    if (retrievalResult.status === 'INSUFFICIENT_BASIS') {
      return {
        status: 'INSUFFICIENT_BASIS',

        frameworkVersion: retrievalResult.frameworkVersion,

        gradeBand: retrievalResult.gradeBand,

        proficiencyLevel: retrievalResult.proficiencyLevel,

        mappingRules: retrievalResult.mappingRules,

        suggestions: [],
      };
    }

    const suggestions: EducationPlanPedagogicalSuggestion[] = [];

    for (const candidate of retrievalResult.candidates) {
      const generatorInput: PedagogicalSuggestionGeneratorInput = {
        subjectName: input.subjectName,

        gradeLevel: input.gradeLevel,

        contentText: input.contentText,

        conditions: input.conditions,

        frameworkVersion: retrievalResult.frameworkVersion,

        mappingRules: retrievalResult.mappingRules,

        candidate,
      };

      const generated = parseGeneratedPedagogicalContent(
        await this.generator.generate(generatorInput),
      );

      suggestions.push({
        candidate,

        ...generated,
      });
    }

    return {
      status: 'SUGGESTIONS_GENERATED',

      frameworkVersion: retrievalResult.frameworkVersion,

      gradeBand: retrievalResult.gradeBand,

      proficiencyLevel: retrievalResult.proficiencyLevel,

      mappingRules: retrievalResult.mappingRules,

      suggestions,
    };
  }
}
