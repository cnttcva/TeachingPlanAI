import type {
  EducationPlanPedagogicalSuggestionResult,
  EducationPlanPedagogicalSuggestionTarget,
} from '@teaching-plan-ai/contracts';

import type { AuthenticatedPrincipal } from '../../authentication/application/authenticated-principal';
import type { EducationPlanDigitalCompetencyService } from '../../digital-competency-suggestions/application/education-plan-digital-competency.service';
import {
  EducationPlanPedagogicalSuggestionContextInvalidError,
  EducationPlanPedagogicalSuggestionGenerationInvalidError,
  EducationPlanPedagogicalSuggestionService,
} from './education-plan-pedagogical-suggestion.service';
import type { PedagogicalSuggestionGenerator } from './pedagogical-suggestion-generator-port';
import type { SchoolUnitPedagogicalSuggestionGeneratorResolver } from './school-unit-pedagogical-suggestion-generator-resolver-port';

export class EducationPlanPedagogicalSuggestionProviderUnavailableError extends Error {
  constructor() {
    super('No usable AI provider is configured for the SchoolUnit.');

    this.name = 'EducationPlanPedagogicalSuggestionProviderUnavailableError';
  }
}

export class EducationPlanPedagogicalSuggestionProviderRequestFailedError extends Error {
  constructor() {
    super('The AI provider failed to generate a pedagogical suggestion.');

    this.name = 'EducationPlanPedagogicalSuggestionProviderRequestFailedError';
  }
}

export class EducationPlanPedagogicalSuggestionRateLimitedError extends Error {
  constructor() {
    super('The AI provider rate limit was exceeded.');

    this.name = 'EducationPlanPedagogicalSuggestionRateLimitedError';
  }
}

function isProviderRateLimitError(error: unknown): boolean {
  if (typeof error === 'object' && error !== null && !Array.isArray(error)) {
    const record = error as Record<string, unknown>;
    const markers = [record['status'], record['statusCode'], record['code']];

    if (
      markers.some(
        (value) =>
          value === 429 ||
          value === '429' ||
          value === 'RESOURCE_EXHAUSTED' ||
          value === 'too_many_requests',
      )
    ) {
      return true;
    }
  }

  const message =
    error instanceof Error ? error.message : typeof error === 'string' ? error : '';

  return /\b429\b|too many requests|quota exceeded|rate limit|resource exhausted/i.test(message);
}

export class EducationPlanPedagogicalSuggestionOrchestrationService {
  constructor(
    private readonly digitalCompetencyService: EducationPlanDigitalCompetencyService,

    private readonly resolver: SchoolUnitPedagogicalSuggestionGeneratorResolver,
  ) {}

  async generate(
    principal: AuthenticatedPrincipal,
    id: string,
    distributionTargets: readonly EducationPlanPedagogicalSuggestionTarget[] = [],
  ): Promise<EducationPlanPedagogicalSuggestionResult> {
    const context = await this.digitalCompetencyService.getCandidateContext(principal, id);

    const retrievalResult = context.retrievalResult;

    /*
     * Deterministic retrieval remains the authority.
     * If there is insufficient basis, do not resolve or call any AI provider.
     */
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

    let generator: PedagogicalSuggestionGenerator | null;

    try {
      generator = await this.resolver.resolve(principal.schoolUnitId);
    } catch {
      throw new EducationPlanPedagogicalSuggestionProviderUnavailableError();
    }

    if (generator === null) {
      throw new EducationPlanPedagogicalSuggestionProviderUnavailableError();
    }

    const service = new EducationPlanPedagogicalSuggestionService(generator);

    try {
      return await service.generate({
        subjectName: context.plan.subjectName,

        gradeLevel: context.plan.gradeLevel,

        contentText: context.plan.contentText as string,

        conditions: context.plan.conditions as NonNullable<typeof context.plan.conditions>,

        retrievalResult,

        distributionTargets,
      });
    } catch (error: unknown) {
      if (
        error instanceof EducationPlanPedagogicalSuggestionGenerationInvalidError ||
        error instanceof EducationPlanPedagogicalSuggestionContextInvalidError
      ) {
        throw error;
      }

      if (isProviderRateLimitError(error)) {
        throw new EducationPlanPedagogicalSuggestionRateLimitedError();
      }

      throw new EducationPlanPedagogicalSuggestionProviderRequestFailedError();
    }
  }
}
