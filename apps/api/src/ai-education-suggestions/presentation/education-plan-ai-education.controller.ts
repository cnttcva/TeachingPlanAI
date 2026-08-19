import type {
  EducationPlanAiEducationOpportunityResult,
  EducationPlanAiEducationReviewRun,
} from '@teaching-plan-ai/contracts';
import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  Get,
  NotFoundException,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';

import type { AuthenticatedRequest } from '../../authentication/presentation/session-authentication.guard';
import { SessionAuthenticationGuard } from '../../authentication/presentation/session-authentication.guard';
// eslint-disable-next-line @typescript-eslint/consistent-type-imports -- NestJS dependency injection requires runtime class.
import {
  EducationPlanAiEducationFinalizedError,
  EducationPlanAiEducationNotFoundError,
  EducationPlanAiEducationReviewNotFoundError,
  EducationPlanAiEducationReviewStaleError,
  EducationPlanAiEducationService,
  EducationPlanAiEducationValidationError,
} from '../application/education-plan-ai-education.service';

function throwAiEducationHttpError(error: unknown): never {
  if (error instanceof EducationPlanAiEducationNotFoundError) {
    throw new NotFoundException({
      code: 'EDUCATION_PLAN_NOT_FOUND',
      message: 'Không tìm thấy Kế hoạch giáo dục.',
    });
  }

  if (error instanceof EducationPlanAiEducationReviewNotFoundError) {
    throw new NotFoundException({
      code: 'EDUCATION_PLAN_AI_EDUCATION_REVIEW_NOT_FOUND',
      message: 'Chưa có phiên rà soát tích hợp giáo dục AI.',
    });
  }

  if (error instanceof EducationPlanAiEducationValidationError) {
    throw new BadRequestException({
      code: 'EDUCATION_PLAN_AI_EDUCATION_INPUT_INVALID',
      message: 'Dữ liệu hoặc xác nhận bối cảnh tích hợp giáo dục AI chưa hợp lệ.',
    });
  }

  if (error instanceof EducationPlanAiEducationFinalizedError) {
    throw new ConflictException({
      code: 'EDUCATION_PLAN_ALREADY_FINALIZED',
      message: 'Kế hoạch giáo dục đã được chốt.',
    });
  }

  if (error instanceof EducationPlanAiEducationReviewStaleError) {
    throw new ConflictException({
      code: 'EDUCATION_PLAN_AI_EDUCATION_REVIEW_STALE',
      message: 'Kế hoạch đã thay đổi. Hãy rà soát lại cơ hội tích hợp giáo dục AI.',
    });
  }

  throw error;
}

@Controller('education-plans')
@UseGuards(SessionAuthenticationGuard)
export class EducationPlanAiEducationController {
  constructor(private readonly service: EducationPlanAiEducationService) {}

  @Get(':id/ai-education-opportunities')
  async getOpportunities(
    @Req() request: AuthenticatedRequest,
    @Param('id') id: string,
  ): Promise<EducationPlanAiEducationOpportunityResult> {
    try {
      return await this.service.getOpportunities(request.authenticatedPrincipal, id);
    } catch (error: unknown) {
      return throwAiEducationHttpError(error);
    }
  }

  @Post(':id/ai-education-suggestions')
  async generate(
    @Req() request: AuthenticatedRequest,
    @Param('id') id: string,
    @Body() body: unknown,
  ): Promise<EducationPlanAiEducationReviewRun> {
    try {
      return await this.service.generate(request.authenticatedPrincipal, id, body);
    } catch (error: unknown) {
      return throwAiEducationHttpError(error);
    }
  }

  @Get(':id/ai-education-suggestion-reviews')
  async getLatest(
    @Req() request: AuthenticatedRequest,
    @Param('id') id: string,
  ): Promise<EducationPlanAiEducationReviewRun> {
    try {
      return await this.service.getLatest(request.authenticatedPrincipal, id);
    } catch (error: unknown) {
      return throwAiEducationHttpError(error);
    }
  }

  @Patch(':id/ai-education-suggestion-reviews/:reviewId')
  async update(
    @Req() request: AuthenticatedRequest,
    @Param('id') id: string,
    @Param('reviewId') reviewId: string,
    @Body() body: unknown,
  ): Promise<EducationPlanAiEducationReviewRun> {
    try {
      return await this.service.updateReview(request.authenticatedPrincipal, id, reviewId, body);
    } catch (error: unknown) {
      return throwAiEducationHttpError(error);
    }
  }
}
