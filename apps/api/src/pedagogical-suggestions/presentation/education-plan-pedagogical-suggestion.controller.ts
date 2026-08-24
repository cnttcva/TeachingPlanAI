import type { EducationPlanPedagogicalSuggestionResult } from '@teaching-plan-ai/contracts';
import {
  BadGatewayException,
  BadRequestException,
  ConflictException,
  Controller,
  HttpException,
  Inject,
  InternalServerErrorException,
  NotFoundException,
  Param,
  Post,
  Req,
  ServiceUnavailableException,
  UseGuards,
} from '@nestjs/common';

import type { AuthenticatedRequest } from '../../authentication/presentation/session-authentication.guard';
import { SessionAuthenticationGuard } from '../../authentication/presentation/session-authentication.guard';
import {
  EducationPlanDigitalCompetencyLessonOpportunityInputIncompleteError,
  EducationPlanDigitalCompetencyLessonOpportunityNotFoundError,
  EducationPlanDigitalCompetencyLessonOpportunityUnsupportedGradeError,
} from '../../digital-competency-suggestions/application/education-plan-digital-competency-lesson-opportunity.service';
import {
  EducationPlanDigitalCompetencyInputIncompleteError,
  EducationPlanDigitalCompetencyNotFoundError,
  EducationPlanDigitalCompetencyUnsupportedGradeError,
} from '../../digital-competency-suggestions/application/education-plan-digital-competency.service';
import {
  EducationPlanPedagogicalReviewPlanFinalizedError,
  EducationPlanPedagogicalReviewService,
  EducationPlanPedagogicalReviewStaleError,
} from '../application/education-plan-pedagogical-review.service';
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

@Controller('education-plans')
@UseGuards(SessionAuthenticationGuard)
export class EducationPlanPedagogicalSuggestionController {
  constructor(
    private readonly service: EducationPlanPedagogicalSuggestionOrchestrationService,
    @Inject(EducationPlanPedagogicalReviewService)
    private readonly reviewService: EducationPlanPedagogicalReviewService,
  ) {}

  @Post(':id/pedagogical-suggestions')
  async generate(
    @Req()
    request: AuthenticatedRequest,

    @Param('id')
    id: string,
  ): Promise<EducationPlanPedagogicalSuggestionResult> {
    try {
      const persistenceContext = await this.reviewService.captureGenerationContext(
        request.authenticatedPrincipal,
        id,
      );

      const result = await this.service.generate(
        request.authenticatedPrincipal,
        id,
        persistenceContext,
      );

      await this.reviewService.persistGeneratedResult(
        request.authenticatedPrincipal,
        id,
        persistenceContext,
        result,
      );

      return result;
    } catch (error: unknown) {
      if (
        error instanceof EducationPlanDigitalCompetencyNotFoundError ||
        error instanceof EducationPlanDigitalCompetencyLessonOpportunityNotFoundError
      ) {
        throw new NotFoundException({
          code: 'EDUCATION_PLAN_NOT_FOUND',
          message: 'Không tìm thấy Kế hoạch giáo dục.',
        });
      }

      if (
        error instanceof EducationPlanDigitalCompetencyInputIncompleteError ||
        error instanceof EducationPlanDigitalCompetencyLessonOpportunityInputIncompleteError
      ) {
        throw new BadRequestException({
          code: 'EDUCATION_PLAN_PEDAGOGICAL_SUGGESTION_INPUT_INCOMPLETE',
          message:
            'Cần có nội dung Kế hoạch giáo dục, phân phối bài học và điều kiện thực tế trước khi AI đề xuất cách tích hợp.',
        });
      }

      if (
        error instanceof EducationPlanDigitalCompetencyUnsupportedGradeError ||
        error instanceof EducationPlanDigitalCompetencyLessonOpportunityUnsupportedGradeError
      ) {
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
              'Dịch vụ AI đang tạm vượt hạn mức xử lý. Vui lòng chờ khoảng 1 phút rồi thử lại.',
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
          message:
            'Ngữ cảnh cơ hội tích hợp năng lực số không hợp lệ cho quá trình tạo đề xuất AI.',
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
