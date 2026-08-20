import type {
  EducationPlanPedagogicalSuggestionResult,
  EducationPlanPedagogicalSuggestionTarget,
} from '@teaching-plan-ai/contracts';
import { HttpException } from '@nestjs/common';

import type { AuthenticatedPrincipal } from '../../authentication/application/authenticated-principal';
import type { AuthenticatedRequest } from '../../authentication/presentation/session-authentication.guard';
import {
  EducationPlanDigitalCompetencyInputIncompleteError,
  EducationPlanDigitalCompetencyNotFoundError,
  EducationPlanDigitalCompetencyUnsupportedGradeError,
} from '../../digital-competency-suggestions/application/education-plan-digital-competency.service';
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
import type { EducationPlanPedagogicalReviewService } from '../application/education-plan-pedagogical-review.service';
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
    [
      principal: AuthenticatedPrincipal,
      id: string,
      distributionTargets?: readonly EducationPlanPedagogicalSuggestionTarget[],
    ]
  >();

  const service = {
    generate,
  } as unknown as EducationPlanPedagogicalSuggestionOrchestrationService;

  const controller = new EducationPlanPedagogicalSuggestionController(service);

  return {
    controller,
    generate,
  };
}

describe('EducationPlanPedagogicalSuggestionController', () => {
  it('uses the authenticated principal and plan id for generation', async () => {
    const harness = createHarness();

    harness.generate.mockResolvedValue(successResult);

    await expect(harness.controller.generate(request, planId)).resolves.toEqual(successResult);

    expect(harness.generate).toHaveBeenCalledWith(principal, planId, []);
  });

  it('passes persisted PL III distribution targets into AI generation', async () => {
    const harness = createHarness();
    const distributionTargets = [
      {
        kind: 'PL3_DISTRIBUTION' as const,
        distributionIndex: 1,
        lessonNameSnapshot: 'Bài 2. Tìm kiếm thông tin',
      },
    ];
    const generationContext = {
      planRevision: 3,
      subjectName: 'Tin học',
      gradeLevel: 6,
      contentText: 'Nội dung đã lưu.',
      conditions: {
        internetAccess: 'STABLE' as const,
        studentDeviceAccess: 'SHARED' as const,
        teacherDeviceAvailable: true,
        classroomDisplayAvailable: true,
        computerLabAvailable: false,
        studentDigitalReadiness: 'MIXED' as const,
        classSize: 40,
        additionalNotes: '',
      },
      distributionTargets,
    };
    const captureGenerationContext = jest.fn().mockResolvedValue(generationContext);
    const persistGeneratedResult = jest.fn().mockResolvedValue(undefined);
    const reviewService = {
      captureGenerationContext,
      persistGeneratedResult,
    } as unknown as EducationPlanPedagogicalReviewService;
    const controller = new EducationPlanPedagogicalSuggestionController(
      {
        generate: harness.generate,
      } as unknown as EducationPlanPedagogicalSuggestionOrchestrationService,
      reviewService,
    );

    harness.generate.mockResolvedValue(successResult);

    await expect(controller.generate(request, planId)).resolves.toEqual(successResult);

    expect(harness.generate).toHaveBeenCalledWith(principal, planId, distributionTargets);
    expect(persistGeneratedResult).toHaveBeenCalledWith(
      principal,
      planId,
      generationContext,
      successResult,
    );
  });

  it('maps an inaccessible or invalid plan to HTTP 404', async () => {
    const harness = createHarness();

    harness.generate.mockRejectedValue(new EducationPlanDigitalCompetencyNotFoundError());

    await expectHttpError(
      harness.controller.generate(request, planId),
      404,
      'EDUCATION_PLAN_NOT_FOUND',
    );
  });

  it('maps incomplete persisted inputs to HTTP 400', async () => {
    const harness = createHarness();

    harness.generate.mockRejectedValue(new EducationPlanDigitalCompetencyInputIncompleteError());

    await expectHttpError(
      harness.controller.generate(request, planId),
      400,
      'EDUCATION_PLAN_PEDAGOGICAL_SUGGESTION_INPUT_INCOMPLETE',
    );
  });

  it('maps unsupported THCS grade context to HTTP 400', async () => {
    const harness = createHarness();

    harness.generate.mockRejectedValue(new EducationPlanDigitalCompetencyUnsupportedGradeError());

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

  it('maps provider quota/rate limit failures to HTTP 429', async () => {
    const harness = createHarness();

    harness.generate.mockRejectedValue(
      new EducationPlanPedagogicalSuggestionRateLimitedError(),
    );

    await expectHttpError(
      harness.controller.generate(request, planId),
      429,
      'AI_PEDAGOGICAL_SUGGESTION_RATE_LIMITED',
    );
  });

  it('maps provider runtime failures to HTTP 502', async () => {
    const harness = createHarness();

    harness.generate.mockRejectedValue(
      new EducationPlanPedagogicalSuggestionProviderRequestFailedError(),
    );

    await expectHttpError(
      harness.controller.generate(request, planId),
      502,
      'AI_PEDAGOGICAL_SUGGESTION_GENERATION_FAILED',
    );
  });

  it('maps invalid provider output to HTTP 502', async () => {
    const harness = createHarness();

    harness.generate.mockRejectedValue(
      new EducationPlanPedagogicalSuggestionGenerationInvalidError(),
    );

    await expectHttpError(
      harness.controller.generate(request, planId),
      502,
      'AI_PEDAGOGICAL_SUGGESTION_GENERATION_FAILED',
    );
  });

  it('maps an invalid internal retrieval context to HTTP 500', async () => {
    const harness = createHarness();

    harness.generate.mockRejectedValue(new EducationPlanPedagogicalSuggestionContextInvalidError());

    await expectHttpError(
      harness.controller.generate(request, planId),
      500,
      'AI_PEDAGOGICAL_SUGGESTION_CONTEXT_INVALID',
    );
  });
});
