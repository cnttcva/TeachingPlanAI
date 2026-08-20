import type { EducationPlanPedagogicalSuggestionResult } from '@teaching-plan-ai/contracts';
import {
  BadGatewayException,
  BadRequestException,
  Controller,
  HttpException,
  InternalServerErrorException,
  NotFoundException,
  Param,
  Post,
  Req,
  ServiceUnavailableException,
  UseGuards,
  Optional,
  ConflictException,
  Inject,
} from '@nestjs/common';

import type { AuthenticatedRequest } from '../../authentication/presentation/session-authentication.guard';
import { SessionAuthenticationGuard } from '../../authentication/presentation/session-authentication.guard';
import {
  EducationPlanDigitalCompetencyInputIncompleteError,
  EducationPlanDigitalCompetencyNotFoundError,
  EducationPlanDigitalCompetencyUnsupportedGradeError,
} from '../../digital-competency-suggestions/application/education-plan-digital-competency.service';
import {
  EducationPlanPedagogicalSuggestionContextInvalidError,
  EducationPlanPedagogicalSuggestionGenerationInvalidError,
} from '../application/education-plan-pedagogical-suggestion.service';
// eslint-disable-next-line @typescript-eslint/consistent-type-imports -- NestJS dependency injection requires the runtime class.
import {
  EducationPlanPedagogicalSuggestionOrchestrationService,
  EducationPlanPedagogicalSuggestionProviderRequestFailedError,
  EducationPlanPedagogicalSuggestionProviderUnavailableError,
  EducationPlanPedagogicalSuggestionRateLimitedError,
} from '../application/education-plan-pedagogical-suggestion-orchestration.service';

import {
  EducationPlanPedagogicalReviewPlanFinalizedError,
  EducationPlanPedagogicalReviewService,
  EducationPlanPedagogicalReviewStaleError,
} from '../application/education-plan-pedagogical-review.service';
@Controller('education-plans')
@UseGuards(SessionAuthenticationGuard)
export class EducationPlanPedagogicalSuggestionController {
  constructor(
    private readonly service: EducationPlanPedagogicalSuggestionOrchestrationService,

    @Optional()
    @Inject(EducationPlanPedagogicalReviewService)
    private readonly reviewService?: EducationPlanPedagogicalReviewService,
  ) {}

  @Post(':id/pedagogical-suggestions')
  async generate(
    @Req()
    request: AuthenticatedRequest,

    @Param('id')
    id: string,
  ): Promise<EducationPlanPedagogicalSuggestionResult> {
    try {
      const persistenceContext =
        this.reviewService === undefined
          ? null
          : await this.reviewService.captureGenerationContext(request.authenticatedPrincipal, id);

      const result = await this.service.generate(
        request.authenticatedPrincipal,
        id,
        persistenceContext?.distributionTargets ?? [],
      );

      if (this.reviewService !== undefined && persistenceContext !== null) {
        await this.reviewService.persistGeneratedResult(
          request.authenticatedPrincipal,
          id,
          persistenceContext,
          result,
        );
      }

      return result;
    } catch (error: unknown) {
      if (error instanceof EducationPlanDigitalCompetencyNotFoundError) {
        throw new NotFoundException({
          code: 'EDUCATION_PLAN_NOT_FOUND',
          message: 'Không tìm thấy Kế hoạch giáo dục.',
        });
      }

      if (error instanceof EducationPlanDigitalCompetencyInputIncompleteError) {
        throw new BadRequestException({
          code: 'EDUCATION_PLAN_PEDAGOGICAL_SUGGESTION_INPUT_INCOMPLETE',
          message:
            'Cần có nội dung Kế hoạch giáo dục và điều kiện thực tế trước khi AI đề xuất cách tích hợp.',
        });
      }

      if (error instanceof EducationPlanDigitalCompetencyUnsupportedGradeError) {
        throw new BadRequestException({
          code: 'EDUCATION_PLAN_PEDAGOGICAL_SUGGESTION_GRADE_UNSUPPORTED',
          message: 'Chức năng AI đề xuất tích hợp hiện hỗ trợ lớp 6 đến lớp 9.',
        });
      }

      if (error instanceof EducationPlanPedagogicalSuggestionProviderUnavailableError) {
        throw new ServiceUnavailableException({
          code: 'AI_PROVIDER_NOT_CONFIGURED',
          message: 'Đơn vị trường học hiện chưa có cấu hình AI khả dụng.',
        });
      }

      if (error instanceof EducationPlanPedagogicalSuggestionRateLimitedError) {
        throw new HttpException(
          {
            code: 'AI_PEDAGOGICAL_SUGGESTION_RATE_LIMITED',
            message:
              'D\u1ecbch v\u1ee5 AI \u0111ang t\u1ea1m v\u01b0\u1ee3t h\u1ea1n m\u1ee9c x\u1eed l\u00fd. Vui l\u00f2ng ch\u1edd kho\u1ea3ng 1 ph\u00fat r\u1ed3i th\u1eed l\u1ea1i.',
          },
          429,
        );
      }

      if (
        error instanceof EducationPlanPedagogicalSuggestionProviderRequestFailedError ||
        error instanceof EducationPlanPedagogicalSuggestionGenerationInvalidError
      ) {
        throw new BadGatewayException({
          code: 'AI_PEDAGOGICAL_SUGGESTION_GENERATION_FAILED',
          message: 'Dịch vụ AI chưa tạo được đề xuất hợp lệ. Vui lòng thử lại.',
        });
      }

      if (error instanceof EducationPlanPedagogicalSuggestionContextInvalidError) {
        throw new InternalServerErrorException({
          code: 'AI_PEDAGOGICAL_SUGGESTION_CONTEXT_INVALID',
          message: 'Ngữ cảnh gợi ý năng lực số không hợp lệ cho quá trình tạo đề xuất AI.',
        });
      }

      if (error instanceof EducationPlanPedagogicalReviewPlanFinalizedError) {
        throw new ConflictException({
          code: 'EDUCATION_PLAN_ALREADY_FINALIZED',
          message: 'Kế hoạch giáo dục đã được chốt.',
        });
      }

      if (error instanceof EducationPlanPedagogicalReviewStaleError) {
        throw new ConflictException({
          code: 'EDUCATION_PLAN_PEDAGOGICAL_REVIEW_STALE',
          message: 'Kế hoạch đã thay đổi trong lúc AI phân tích. Vui lòng tạo lại đề xuất.',
        });
      }
      throw error;
    }
  }
}
