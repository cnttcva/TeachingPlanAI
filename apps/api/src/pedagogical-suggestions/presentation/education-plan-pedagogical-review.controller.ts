import type {
  EducationPlanDetail,
  EducationPlanPedagogicalReviewRun,
  UpdateEducationPlanPedagogicalSuggestionReviewRequest,
} from '@teaching-plan-ai/contracts';
import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  NotFoundException,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';

import type { AuthenticatedRequest } from '../../authentication/presentation/session-authentication.guard';
import { SessionAuthenticationGuard } from '../../authentication/presentation/session-authentication.guard';
import {
  EducationPlanDigitalCompetencyInputIncompleteError,
  EducationPlanDigitalCompetencyNotFoundError,
} from '../../digital-competency-suggestions/application/education-plan-digital-competency.service';
// eslint-disable-next-line @typescript-eslint/consistent-type-imports -- NestJS dependency injection requires the runtime class.
import {
  EducationPlanFinalizationPendingReviewsError,
  EducationPlanFinalizationReviewRequiredError,
  EducationPlanPedagogicalReviewAssignmentConflictError,
  EducationPlanPedagogicalReviewNotFoundError,
  EducationPlanPedagogicalReviewPlanFinalizedError,
  EducationPlanPedagogicalReviewService,
  EducationPlanPedagogicalReviewStaleError,
  EducationPlanPedagogicalReviewTargetInvalidError,
  EducationPlanPedagogicalReviewValidationError,
} from '../application/education-plan-pedagogical-review.service';

function throwReviewHttpError(error: unknown): never {
  if (error instanceof EducationPlanDigitalCompetencyNotFoundError) {
    throw new NotFoundException({
      code: 'EDUCATION_PLAN_NOT_FOUND',
      message: 'Không tìm thấy Kế hoạch giáo dục.',
    });
  }

  if (error instanceof EducationPlanPedagogicalReviewNotFoundError) {
    throw new NotFoundException({
      code: 'EDUCATION_PLAN_PEDAGOGICAL_REVIEW_NOT_FOUND',
      message: 'Chưa có phiên rà soát đề xuất sư phạm.',
    });
  }

  if (error instanceof EducationPlanPedagogicalReviewValidationError) {
    throw new BadRequestException({
      code: 'EDUCATION_PLAN_PEDAGOGICAL_REVIEW_REQUEST_INVALID',
      message: 'Nội dung rà soát đề xuất sư phạm chưa hợp lệ.',
    });
  }

  if (error instanceof EducationPlanPedagogicalReviewPlanFinalizedError) {
    throw new ConflictException({
      code: 'EDUCATION_PLAN_ALREADY_FINALIZED',
      message: 'Kế hoạch giáo dục đã được chốt.',
    });
  }

  if (error instanceof EducationPlanPedagogicalReviewAssignmentConflictError) {
    throw new ConflictException({
      code: 'EDUCATION_PLAN_DIGITAL_COMPETENCY_ASSIGNMENT_CONFLICT',
      message: 'Bài học và thành phần năng lực số này đã có một nội dung tích hợp đang hoạt động.',
    });
  }

  if (error instanceof EducationPlanPedagogicalReviewStaleError) {
    throw new ConflictException({
      code: 'EDUCATION_PLAN_PEDAGOGICAL_REVIEW_STALE',
      message: 'Kế hoạch đã thay đổi. Cần tạo lại đề xuất sư phạm trước khi tiếp tục.',
    });
  }

  if (error instanceof EducationPlanPedagogicalReviewTargetInvalidError) {
    throw new ConflictException({
      code: 'EDUCATION_PLAN_PEDAGOGICAL_REVIEW_TARGET_INVALID',
      message: 'Bài học được chọn cho đề xuất không còn khớp với cấu trúc Phụ lục III hiện tại.',
    });
  }

  if (error instanceof EducationPlanDigitalCompetencyInputIncompleteError) {
    throw new BadRequestException({
      code: 'EDUCATION_PLAN_FINALIZATION_INPUT_INCOMPLETE',
      message:
        'Cần có nội dung, điều kiện thực tế, Tổ chuyên môn, địa danh ký và ngày ký trước khi chốt kế hoạch.',
    });
  }

  if (error instanceof EducationPlanFinalizationReviewRequiredError) {
    throw new ConflictException({
      code: 'EDUCATION_PLAN_FINALIZATION_REVIEW_REQUIRED',
      message: 'Cần tạo và rà soát đề xuất sư phạm trước khi chốt kế hoạch.',
    });
  }

  if (error instanceof EducationPlanFinalizationPendingReviewsError) {
    throw new ConflictException({
      code: 'EDUCATION_PLAN_FINALIZATION_PENDING_REVIEWS',
      message: 'Cần chấp nhận hoặc từ chối tất cả đề xuất trước khi chốt kế hoạch.',
    });
  }

  throw error;
}

@Controller('education-plans')
@UseGuards(SessionAuthenticationGuard)
export class EducationPlanPedagogicalReviewController {
  constructor(private readonly service: EducationPlanPedagogicalReviewService) {}

  @Get(':id/pedagogical-suggestion-reviews')
  async getLatest(
    @Req() request: AuthenticatedRequest,
    @Param('id') id: string,
  ): Promise<EducationPlanPedagogicalReviewRun> {
    try {
      return await this.service.getLatest(request.authenticatedPrincipal, id);
    } catch (error: unknown) {
      return throwReviewHttpError(error);
    }
  }

  @Patch(':id/pedagogical-suggestion-reviews/:reviewId')
  async updateReview(
    @Req() request: AuthenticatedRequest,
    @Param('id') id: string,
    @Param('reviewId') reviewId: string,
    @Body() body: UpdateEducationPlanPedagogicalSuggestionReviewRequest,
  ): Promise<EducationPlanPedagogicalReviewRun> {
    try {
      return await this.service.updateReview(request.authenticatedPrincipal, id, reviewId, body);
    } catch (error: unknown) {
      return throwReviewHttpError(error);
    }
  }

  @Post(':id/finalize')
  @HttpCode(HttpStatus.OK)
  async finalize(
    @Req() request: AuthenticatedRequest,
    @Param('id') id: string,
  ): Promise<EducationPlanDetail> {
    try {
      return await this.service.finalize(request.authenticatedPrincipal, id);
    } catch (error: unknown) {
      return throwReviewHttpError(error);
    }
  }
}
