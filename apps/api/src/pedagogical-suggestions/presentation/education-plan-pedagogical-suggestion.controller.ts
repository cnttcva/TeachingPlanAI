import type { EducationPlanPedagogicalSuggestionResult } from '@teaching-plan-ai/contracts';
import {
  BadGatewayException,
  BadRequestException,
  Controller,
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
} from '../application/education-plan-pedagogical-suggestion-orchestration.service';

@Controller('education-plans')
@UseGuards(SessionAuthenticationGuard)
export class EducationPlanPedagogicalSuggestionController {
  constructor(private readonly service: EducationPlanPedagogicalSuggestionOrchestrationService) {}

  @Post(':id/pedagogical-suggestions')
  async generate(
    @Req()
    request: AuthenticatedRequest,

    @Param('id')
    id: string,
  ): Promise<EducationPlanPedagogicalSuggestionResult> {
    try {
      return await this.service.generate(request.authenticatedPrincipal, id);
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

      throw error;
    }
  }
}
