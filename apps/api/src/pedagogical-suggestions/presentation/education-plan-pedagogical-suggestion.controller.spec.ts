import type { EducationPlanPedagogicalSuggestionResult } from '@teaching-plan-ai/contracts';
import { HttpException } from '@nestjs/common';

import type { AuthenticatedPrincipal } from '../../authentication/application/authenticated-principal';
import type { AuthenticatedRequest } from '../../authentication/presentation/session-authentication.guard';
import {
  EducationPlanDigitalCompetencyLessonOpportunityInputIncompleteError,
  EducationPlanDigitalCompetencyLessonOpportunityNotFoundError,
  EducationPlanDigitalCompetencyLessonOpportunityUnsupportedGradeError,
} from '../../digital-competency-suggestions/application/education-plan-digital-competency-lesson-opportunity.service';
import { EducationPlanDigitalCompetencyNotFoundError } from '../../digital-competency-suggestions/application/education-plan-digital-competency.service';
import type { EducationPlanPedagogicalReviewService } from '../application/education-plan-pedagogical-review.service';
import {
  EducationPlanPedagogicalSuggestionContextInvalidError,
  EducationPlanPedagogicalSuggestionGenerationInvalidError,
} from '../application/education-plan-pedagogical-suggestion.service';
import type { EducationPlanPedagogicalSuggestionOrchestrationService } from '../application/education-plan-pedagogical-suggestion-orchestration.service';
import {
  EducationPlanPedagogicalSuggestionProviderRequestFailedError,
  EducationPlanPedagogicalSuggestionProviderUnavailableError,
  EducationPlanPedagogicalSuggestionRateLimitedError,
} from '../application/education-plan-pedagogical-suggestion-orchestration.service';
import type { EducationPlanPedagogicalReviewGenerationContext } from '../application/pedagogical-review.repository-port';
import { EducationPlanPedagogicalSuggestionController } from './education-plan-pedagogical-suggestion.controller';

const principal: AuthenticatedPrincipal = {
  sessionId: '00000000-0000-4000-8000-000000000001',
  userId: '00000000-0000-4000-8000-000000000002',
  schoolUnitMembershipId: '00000000-0000-4000-8000-000000000003',
  schoolUnitId: '00000000-0000-4000-8000-000000000004',
};

const planId = '00000000-0000-4000-8000-000000000005';

const request = {
  authenticatedPrincipal: principal,
} as AuthenticatedRequest;

const generationContext: EducationPlanPedagogicalReviewGenerationContext = {
  planRevision: 3,
  subjectName: 'Tin học',
  gradeLevel: 6,
  contentText: 'Nội dung đã lưu.',
  conditions: {
    internetAccess: 'STABLE',
    studentDeviceAccess: 'SHARED',
    teacherDeviceAvailable: true,
    classroomDisplayAvailable: true,
    computerLabAvailable: false,
    studentDigitalReadiness: 'MIXED',
    classSize: 40,
    additionalNotes: '',
  },
  distributionTargets: [
    {
      kind: 'PL3_DISTRIBUTION',
      distributionIndex: 1,
      lessonNameSnapshot: 'Bài 2. Tìm kiếm thông tin',
    },
  ],
};

const successResult: EducationPlanPedagogicalSuggestionResult = {
  status: 'INSUFFICIENT_BASIS',
  frameworkVersion: '1.0',
  gradeBand: '6-7',
  proficiencyLevel: 'TC1',
  mappingRules: [],
  suggestions: [],
};

async function expectHttpError(
  promise: Promise<unknown>,
  expectedStatus: number,
  expectedCode: string,
): Promise<void> {
  try {
    await promise;

    throw new Error('Expected an HttpException.');
  } catch (error: unknown) {
    if (!(error instanceof HttpException)) {
      throw error;
    }

    expect(error.getStatus()).toBe(expectedStatus);
    expect(error.getResponse()).toMatchObject({
      code: expectedCode,
    });
  }
}

function createHarness() {
  const generate = jest.fn<
    Promise<EducationPlanPedagogicalSuggestionResult>,
    [AuthenticatedPrincipal, string, EducationPlanPedagogicalReviewGenerationContext]
  >();

  const service = {
    generate,
  } as unknown as EducationPlanPedagogicalSuggestionOrchestrationService;

  const captureGenerationContext = jest.fn<
    Promise<EducationPlanPedagogicalReviewGenerationContext>,
    [AuthenticatedPrincipal, string]
  >();

  const persistGeneratedResult = jest.fn<
    Promise<unknown>,
    [
      AuthenticatedPrincipal,
      string,
      EducationPlanPedagogicalReviewGenerationContext,
      EducationPlanPedagogicalSuggestionResult,
    ]
  >();

  const reviewService = {
    captureGenerationContext,
    persistGeneratedResult,
  } as unknown as EducationPlanPedagogicalReviewService;

  const controller = new EducationPlanPedagogicalSuggestionController(service, reviewService);

  captureGenerationContext.mockResolvedValue(generationContext);

  return {
    controller,
    generate,
    captureGenerationContext,
    persistGeneratedResult,
  };
}

describe('EducationPlanPedagogicalSuggestionController', () => {
  it('uses one persisted generation context for deterministic opportunity generation and review persistence', async () => {
    const harness = createHarness();

    harness.generate.mockResolvedValue(successResult);
    harness.persistGeneratedResult.mockResolvedValue(undefined);

    await expect(harness.controller.generate(request, planId)).resolves.toEqual(successResult);

    expect(harness.captureGenerationContext).toHaveBeenCalledWith(principal, planId);
    expect(harness.generate).toHaveBeenCalledWith(principal, planId, generationContext);
    expect(harness.persistGeneratedResult).toHaveBeenCalledWith(
      principal,
      planId,
      generationContext,
      successResult,
    );
  });

  it('maps a generation-preflight plan miss to HTTP 404', async () => {
    const harness = createHarness();

    harness.captureGenerationContext.mockRejectedValue(
      new EducationPlanDigitalCompetencyNotFoundError(),
    );

    await expectHttpError(
      harness.controller.generate(request, planId),
      404,
      'EDUCATION_PLAN_NOT_FOUND',
    );
  });

  it('maps a deterministic lesson-opportunity plan miss to HTTP 404', async () => {
    const harness = createHarness();

    harness.generate.mockRejectedValue(
      new EducationPlanDigitalCompetencyLessonOpportunityNotFoundError(),
    );

    await expectHttpError(
      harness.controller.generate(request, planId),
      404,
      'EDUCATION_PLAN_NOT_FOUND',
    );
  });

  it('maps incomplete deterministic lesson context to HTTP 400', async () => {
    const harness = createHarness();

    harness.generate.mockRejectedValue(
      new EducationPlanDigitalCompetencyLessonOpportunityInputIncompleteError(),
    );

    await expectHttpError(
      harness.controller.generate(request, planId),
      400,
      'EDUCATION_PLAN_PEDAGOGICAL_SUGGESTION_INPUT_INCOMPLETE',
    );
  });

  it('maps unsupported THCS grade context to HTTP 400', async () => {
    const harness = createHarness();

    harness.generate.mockRejectedValue(
      new EducationPlanDigitalCompetencyLessonOpportunityUnsupportedGradeError(),
    );

    await expectHttpError(
      harness.controller.generate(request, planId),
      400,
      'EDUCATION_PLAN_PEDAGOGICAL_SUGGESTION_GRADE_UNSUPPORTED',
    );
  });

  it('maps missing SchoolUnit AI provider configuration to HTTP 503', async () => {
    const harness = createHarness();

    harness.generate.mockRejectedValue(
      new EducationPlanPedagogicalSuggestionProviderUnavailableError(),
    );

    await expectHttpError(
      harness.controller.generate(request, planId),
      503,
      'AI_PROVIDER_NOT_CONFIGURED',
    );
  });

  it('maps provider quota or rate-limit failures to HTTP 429', async () => {
    const harness = createHarness();

    harness.generate.mockRejectedValue(new EducationPlanPedagogicalSuggestionRateLimitedError());

    await expectHttpError(
      harness.controller.generate(request, planId),
      429,
      'AI_PEDAGOGICAL_SUGGESTION_RATE_LIMITED',
    );
  });

  it('maps provider runtime or invalid-output failures to HTTP 502', async () => {
    for (const error of [
      new EducationPlanPedagogicalSuggestionProviderRequestFailedError(),
      new EducationPlanPedagogicalSuggestionGenerationInvalidError(),
    ]) {
      const harness = createHarness();

      harness.generate.mockRejectedValue(error);

      await expectHttpError(
        harness.controller.generate(request, planId),
        502,
        'AI_PEDAGOGICAL_SUGGESTION_GENERATION_FAILED',
      );
    }
  });

  it('maps invalid deterministic contextualization state to HTTP 500', async () => {
    const harness = createHarness();

    harness.generate.mockRejectedValue(new EducationPlanPedagogicalSuggestionContextInvalidError());

    await expectHttpError(
      harness.controller.generate(request, planId),
      500,
      'AI_PEDAGOGICAL_SUGGESTION_CONTEXT_INVALID',
    );
  });
});
