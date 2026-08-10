import type { EducationPlanDigitalCompetencySuggestionResult } from '@teaching-plan-ai/contracts';
import {
  BadRequestException,
  Controller,
  Get,
  NotFoundException,
  Param,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { Request } from 'express';

import type { AuthenticatedPrincipal } from '../../authentication/application/authenticated-principal';
import { SessionAuthenticationGuard } from '../../authentication/presentation/session-authentication.guard';
// eslint-disable-next-line @typescript-eslint/consistent-type-imports -- NestJS dependency injection requires the runtime class.
import {
  EducationPlanDigitalCompetencyInputIncompleteError,
  EducationPlanDigitalCompetencyNotFoundError,
  EducationPlanDigitalCompetencyService,
  EducationPlanDigitalCompetencyUnsupportedGradeError,
} from '../application/education-plan-digital-competency.service';

interface AuthenticatedRequest extends Request {
  readonly authenticatedPrincipal: AuthenticatedPrincipal;
}

@Controller('education-plans')
@UseGuards(SessionAuthenticationGuard)
export class EducationPlanDigitalCompetencyController {
  constructor(private readonly service: EducationPlanDigitalCompetencyService) {}

  @Get(':id/digital-competency-candidates')
  async getCandidates(
    @Req()
    request: AuthenticatedRequest,

    @Param('id')
    id: string,
  ): Promise<EducationPlanDigitalCompetencySuggestionResult> {
    try {
      return await this.service.getCandidates(request.authenticatedPrincipal, id);
    } catch (error: unknown) {
      if (error instanceof EducationPlanDigitalCompetencyNotFoundError) {
        throw new NotFoundException({
          code: 'EDUCATION_PLAN_NOT_FOUND',

          message: 'Không tìm thấy Kế hoạch giáo dục.',
        });
      }

      if (error instanceof EducationPlanDigitalCompetencyInputIncompleteError) {
        throw new BadRequestException({
          code: 'EDUCATION_PLAN_DIGITAL_COMPETENCY_INPUT_INCOMPLETE',

          message:
            'Cần có nội dung Kế hoạch giáo dục và Điều kiện thực tế trước khi gợi ý năng lực số.',
        });
      }

      if (error instanceof EducationPlanDigitalCompetencyUnsupportedGradeError) {
        throw new BadRequestException({
          code: 'EDUCATION_PLAN_DIGITAL_COMPETENCY_GRADE_UNSUPPORTED',

          message: 'Chức năng gợi ý năng lực số hiện hỗ trợ lớp 6 đến lớp 9.',
        });
      }

      throw error;
    }
  }
}
