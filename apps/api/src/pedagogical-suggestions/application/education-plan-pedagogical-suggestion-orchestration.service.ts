import type { EducationPlanPedagogicalSuggestionResult } from '@teaching-plan-ai/contracts';

import type { AuthenticatedPrincipal } from '../../authentication/application/authenticated-principal';
import type { EducationPlanDigitalCompetencyLessonOpportunityService } from '../../digital-competency-suggestions/application/education-plan-digital-competency-lesson-opportunity.service';
import {
  EducationPlanPedagogicalSuggestionContextInvalidError,
  EducationPlanPedagogicalSuggestionGenerationInvalidError,
  EducationPlanPedagogicalSuggestionService,
} from './education-plan-pedagogical-suggestion.service';
import type { EducationPlanPedagogicalReviewGenerationContext } from './pedagogical-review.repository-port';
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

  const message = error instanceof Error ? error.message : typeof error === 'string' ? error : '';

  return /\b429\b|too many requests|quota exceeded|rate limit|resource exhausted/i.test(message);
}

function resolveGradeMetadata(gradeLevel: number): {
  readonly gradeBand: '6-7' | '8-9';
  readonly proficiencyLevel: 'TC1' | 'TC2';
} {
  if (gradeLevel >= 6 && gradeLevel <= 7) {
    return {
      gradeBand: '6-7',
      proficiencyLevel: 'TC1',
    };
  }

  if (gradeLevel >= 8 && gradeLevel <= 9) {
    return {
      gradeBand: '8-9',
      proficiencyLevel: 'TC2',
    };
  }

  throw new EducationPlanPedagogicalSuggestionContextInvalidError();
}

export class EducationPlanPedagogicalSuggestionOrchestrationService {
  constructor(
    private readonly lessonOpportunityService: EducationPlanDigitalCompetencyLessonOpportunityService,

    private readonly resolver: SchoolUnitPedagogicalSuggestionGeneratorResolver,
  ) {}

  async generate(
    principal: AuthenticatedPrincipal,
    id: string,
    generationContext: EducationPlanPedagogicalReviewGenerationContext,
  ): Promise<EducationPlanPedagogicalSuggestionResult> {
    const opportunityResult = await this.lessonOpportunityService.getLessonOpportunities(
      principal,
      id,
    );

    if (opportunityResult.planRevision !== generationContext.planRevision) {
      throw new EducationPlanPedagogicalSuggestionContextInvalidError();
    }

    const expectedGrade = resolveGradeMetadata(generationContext.gradeLevel);

    if (opportunityResult.status === 'NO_RELEVANT_OPPORTUNITY') {
      return {
        status: 'INSUFFICIENT_BASIS',
        frameworkVersion: '1.0',
        gradeBand: expectedGrade.gradeBand,
        proficiencyLevel: expectedGrade.proficiencyLevel,
        mappingRules: [],
        suggestions: [],
      };
    }

    if (
      opportunityResult.gradeBand !== expectedGrade.gradeBand ||
      opportunityResult.proficiencyLevel !== expectedGrade.proficiencyLevel
    ) {
      throw new EducationPlanPedagogicalSuggestionContextInvalidError();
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
        subjectName: generationContext.subjectName,
        gradeLevel: generationContext.gradeLevel,
        conditions: generationContext.conditions,
        frameworkVersion: opportunityResult.frameworkVersion,
        gradeBand: opportunityResult.gradeBand,
        proficiencyLevel: opportunityResult.proficiencyLevel,
        mappingRules: opportunityResult.mappingRules,
        opportunities: opportunityResult.opportunities,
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
