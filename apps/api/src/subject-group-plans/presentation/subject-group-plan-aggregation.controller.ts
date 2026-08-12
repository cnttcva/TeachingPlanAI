import type { SubjectGroupPlanAggregationPreview } from '@teaching-plan-ai/contracts';
import {
  BadRequestException,
  ConflictException,
  Controller,
  ForbiddenException,
  Get,
  Param,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { Request } from 'express';

import type { AuthenticatedPrincipal } from '../../authentication/application/authenticated-principal';
import { SessionAuthenticationGuard } from '../../authentication/presentation/session-authentication.guard';
// eslint-disable-next-line @typescript-eslint/consistent-type-imports -- NestJS dependency injection requires the runtime class.
import {
  SubjectGroupPlanAggregationForbiddenError,
  SubjectGroupPlanAggregationService,
  SubjectGroupPlanAggregationSourceSnapshotMismatchError,
  SubjectGroupPlanAggregationValidationError,
} from '../application/subject-group-plan-aggregation.service';

interface AuthenticatedRequest extends Request {
  readonly authenticatedPrincipal: AuthenticatedPrincipal;
}

@Controller('subject-group-plans')
@UseGuards(SessionAuthenticationGuard)
export class SubjectGroupPlanAggregationController {
  constructor(private readonly aggregationService: SubjectGroupPlanAggregationService) {}

  @Get(':subjectGroupPlanId/aggregation')
  async preview(
    @Req()
    request: AuthenticatedRequest,
    @Param('subjectGroupPlanId')
    subjectGroupPlanId: string,
  ): Promise<SubjectGroupPlanAggregationPreview> {
    try {
      return await this.aggregationService.preview(
        request.authenticatedPrincipal,
        subjectGroupPlanId,
      );
    } catch (error: unknown) {
      if (error instanceof SubjectGroupPlanAggregationValidationError) {
        throw new BadRequestException({
          code: 'SUBJECT_GROUP_PLAN_AGGREGATION_REQUEST_INVALID',
          message: 'Thông tin tổng hợp Phụ lục II chưa hợp lệ.',
        });
      }

      if (error instanceof SubjectGroupPlanAggregationForbiddenError) {
        throw new ForbiddenException({
          code: 'SUBJECT_GROUP_PLAN_AGGREGATION_FORBIDDEN',
          message: 'Không có quyền xem tổng hợp Phụ lục II của tổ chuyên môn này.',
        });
      }

      if (error instanceof SubjectGroupPlanAggregationSourceSnapshotMismatchError) {
        throw new ConflictException({
          code: 'SUBJECT_GROUP_PLAN_AGGREGATION_SOURCE_SNAPSHOT_MISMATCH',
          message: 'Nguồn Phụ lục III không còn khớp với snapshot đã chọn.',
          educationPlanId: error.educationPlanId,
        });
      }

      throw error;
    }
  }
}
