import type {
  EducationPlanConditions,
  EducationPlanDigitalCompetencyGradeBand,
  EducationPlanDigitalCompetencyLessonOpportunity,
  EducationPlanDigitalCompetencyProficiencyLevel,
  EducationPlanPedagogicalSuggestion,
  EducationPlanPedagogicalSuggestionResult,
} from '@teaching-plan-ai/contracts';

import type {
  PedagogicalSuggestionGenerator,
  PedagogicalSuggestionGeneratorInput,
  PedagogicalSuggestionGeneratorOpportunityInput,
} from './pedagogical-suggestion-generator-port';

type UnknownRecord = Record<string, unknown>;

interface GeneratedPedagogicalContent {
  readonly opportunityKey: string;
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

  readonly conditions: EducationPlanConditions;

  readonly frameworkVersion: '1.0';

  readonly gradeBand: EducationPlanDigitalCompetencyGradeBand;

  readonly proficiencyLevel: EducationPlanDigitalCompetencyProficiencyLevel;

  readonly mappingRules: readonly string[];

  readonly opportunities: readonly EducationPlanDigitalCompetencyLessonOpportunity[];
}

export class EducationPlanPedagogicalSuggestionGenerationInvalidError extends Error {
  constructor() {
    super('AI pedagogical suggestion output is invalid.');

    this.name = 'EducationPlanPedagogicalSuggestionGenerationInvalidError';
  }
}

export class EducationPlanPedagogicalSuggestionContextInvalidError extends Error {
  constructor() {
    super('Digital Competency lesson-opportunity context is invalid for pedagogical generation.');

    this.name = 'EducationPlanPedagogicalSuggestionContextInvalidError';
  }
}

const maximumAiOpportunitiesPerLesson = 2;
const providerBatchSize = 6;

const generatedPedagogicalKeys = [
  'assessmentSuggestion',
  'integrationSuggestion',
  'learningActivity',
  'opportunityKey',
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

function readOpportunityKey(value: unknown): string {
  if (typeof value !== 'string') {
    throw new EducationPlanPedagogicalSuggestionGenerationInvalidError();
  }

  const normalized = value.trim();

  if (!/^opp-[0-9]+$/u.test(normalized)) {
    throw new EducationPlanPedagogicalSuggestionGenerationInvalidError();
  }

  return normalized;
}

function parseGeneratedPedagogicalItem(value: unknown): GeneratedPedagogicalContent {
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
    opportunityKey: readOpportunityKey(value['opportunityKey']),
    integrationSuggestion: readGeneratedText(value['integrationSuggestion']),
    learningActivity: readGeneratedText(value['learningActivity']),
    studentDigitalAction: readGeneratedText(value['studentDigitalAction']),
    productEvidence: readGeneratedText(value['productEvidence']),
    assessmentSuggestion: readGeneratedText(value['assessmentSuggestion']),
    rationale: readGeneratedText(value['rationale']),
  };
}

function parseGeneratedPedagogicalBatch(
  value: unknown,
  expectedKeys: readonly string[],
): ReadonlyMap<string, GeneratedPedagogicalContent> {
  if (!isRecord(value)) {
    throw new EducationPlanPedagogicalSuggestionGenerationInvalidError();
  }

  const keys = Object.keys(value);

  if (keys.length !== 1 || keys[0] !== 'items' || !Array.isArray(value['items'])) {
    throw new EducationPlanPedagogicalSuggestionGenerationInvalidError();
  }

  if (value['items'].length !== expectedKeys.length) {
    throw new EducationPlanPedagogicalSuggestionGenerationInvalidError();
  }

  const expected = new Set(expectedKeys);
  const parsed = new Map<string, GeneratedPedagogicalContent>();

  for (const item of value['items']) {
    const content = parseGeneratedPedagogicalItem(item);

    if (!expected.has(content.opportunityKey) || parsed.has(content.opportunityKey)) {
      throw new EducationPlanPedagogicalSuggestionGenerationInvalidError();
    }

    parsed.set(content.opportunityKey, content);
  }

  for (const key of expectedKeys) {
    if (!parsed.has(key)) {
      throw new EducationPlanPedagogicalSuggestionGenerationInvalidError();
    }
  }

  return parsed;
}

function validateContext(input: EducationPlanPedagogicalSuggestionInput): void {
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
    input.gradeBand !== expectedGradeBand ||
    input.proficiencyLevel !== expectedProficiencyLevel
  ) {
    throw new EducationPlanPedagogicalSuggestionContextInvalidError();
  }

  for (const opportunity of input.opportunities) {
    if (
      opportunity.target.kind !== 'PL3_DISTRIBUTION' ||
      !Number.isSafeInteger(opportunity.target.distributionIndex) ||
      opportunity.target.distributionIndex < 0 ||
      opportunity.target.lessonNameSnapshot.trim().length === 0 ||
      opportunity.digitalCompetencyComponentId.trim().length === 0 ||
      opportunity.subjectRequirementRefs.length === 0 ||
      opportunity.subjectRequirementRefs.some((value) => value.trim().length === 0)
    ) {
      throw new EducationPlanPedagogicalSuggestionContextInvalidError();
    }
  }
}

function selectOpportunities(
  opportunities: readonly EducationPlanDigitalCompetencyLessonOpportunity[],
): readonly EducationPlanDigitalCompetencyLessonOpportunity[] {
  const countByDistributionIndex = new Map<number, number>();
  const selected: EducationPlanDigitalCompetencyLessonOpportunity[] = [];

  for (const opportunity of opportunities) {
    const distributionIndex = opportunity.target.distributionIndex;
    const current = countByDistributionIndex.get(distributionIndex) ?? 0;

    if (current >= maximumAiOpportunitiesPerLesson) {
      continue;
    }

    countByDistributionIndex.set(distributionIndex, current + 1);
    selected.push(opportunity);
  }

  return selected;
}

function buildGeneratorOpportunities(
  opportunities: readonly EducationPlanDigitalCompetencyLessonOpportunity[],
): readonly PedagogicalSuggestionGeneratorOpportunityInput[] {
  return opportunities.map((opportunity, index) => ({
    opportunityKey: `opp-${index}`,
    target: opportunity.target,
    subjectRequirementRefs: opportunity.subjectRequirementRefs,
    candidate: opportunity.candidate,
  }));
}

function sliceIntoBatches<T>(values: readonly T[], size: number): readonly (readonly T[])[] {
  const batches: T[][] = [];

  for (let index = 0; index < values.length; index += size) {
    batches.push(values.slice(index, index + size));
  }

  return batches;
}

export class EducationPlanPedagogicalSuggestionService {
  constructor(private readonly generator: PedagogicalSuggestionGenerator) {}

  async generate(
    input: EducationPlanPedagogicalSuggestionInput,
  ): Promise<EducationPlanPedagogicalSuggestionResult> {
    validateContext(input);

    const selectedOpportunities = selectOpportunities(input.opportunities);

    if (selectedOpportunities.length === 0) {
      return {
        status: 'INSUFFICIENT_BASIS',
        frameworkVersion: input.frameworkVersion,
        gradeBand: input.gradeBand,
        proficiencyLevel: input.proficiencyLevel,
        mappingRules: input.mappingRules,
        suggestions: [],
      };
    }

    const generatorOpportunities = buildGeneratorOpportunities(selectedOpportunities);
    const generatedByKey = new Map<string, GeneratedPedagogicalContent>();

    for (const batch of sliceIntoBatches(generatorOpportunities, providerBatchSize)) {
      const generatorInput: PedagogicalSuggestionGeneratorInput = {
        subjectName: input.subjectName,
        gradeLevel: input.gradeLevel,
        conditions: input.conditions,
        frameworkVersion: input.frameworkVersion,
        mappingRules: input.mappingRules,
        opportunities: batch,
      };

      const expectedKeys = batch.map((item) => item.opportunityKey);
      const generatedBatch = parseGeneratedPedagogicalBatch(
        await this.generator.generate(generatorInput),
        expectedKeys,
      );

      for (const [key, value] of generatedBatch) {
        if (generatedByKey.has(key)) {
          throw new EducationPlanPedagogicalSuggestionGenerationInvalidError();
        }

        generatedByKey.set(key, value);
      }
    }

    const suggestions: EducationPlanPedagogicalSuggestion[] = selectedOpportunities.map(
      (opportunity, index) => {
        const key = `opp-${index}`;
        const generated = generatedByKey.get(key);

        if (generated === undefined) {
          throw new EducationPlanPedagogicalSuggestionGenerationInvalidError();
        }

        return {
          candidate: opportunity.candidate,
          digitalCompetencyComponentId: opportunity.digitalCompetencyComponentId,
          subjectRequirementRefs: opportunity.subjectRequirementRefs,
          suggestedTarget: opportunity.target,
          integrationSuggestion: generated.integrationSuggestion,
          learningActivity: generated.learningActivity,
          studentDigitalAction: generated.studentDigitalAction,
          productEvidence: generated.productEvidence,
          assessmentSuggestion: generated.assessmentSuggestion,
          rationale: generated.rationale,
        };
      },
    );

    return {
      status: 'SUGGESTIONS_GENERATED',
      frameworkVersion: input.frameworkVersion,
      gradeBand: input.gradeBand,
      proficiencyLevel: input.proficiencyLevel,
      mappingRules: input.mappingRules,
      suggestions,
    };
  }
}
