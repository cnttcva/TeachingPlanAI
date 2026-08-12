import type {
  ResolveSubjectGroupPlanConflictRequest,
  SubjectGroupPlanConflictResolution,
} from '@teaching-plan-ai/contracts';
import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  ForbiddenException,
  Param,
  Put,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { Request } from 'express';

import type { AuthenticatedPrincipal } from '../../authentication/application/authenticated-principal';
import { SessionAuthenticationGuard } from '../../authentication/presentation/session-authentication.guard';
// eslint-disable-next-line @typescript-eslint/consistent-type-imports -- NestJS dependency injection requires the runtime class.
import {
  SubjectGroupPlanResolutionConflictError,
  SubjectGroupPlanResolutionForbiddenError,
  SubjectGroupPlanResolutionService,
  SubjectGroupPlanResolutionValidationError,
} from '../application/subject-group-plan-resolution.service';

interface AuthenticatedRequest extends Request {
  readonly authenticatedPrincipal: AuthenticatedPrincipal;
}

@Controller('subject-group-plans')
@UseGuards(SessionAuthenticationGuard)
export class SubjectGroupPlanResolutionController {
  constructor(private readonly resolutionService: SubjectGroupPlanResolutionService) {}

  @Put(':subjectGroupPlanId/resolutions')
  async resolve(
    @Req()
    request: AuthenticatedRequest,
    @Param('subjectGroupPlanId')
    subjectGroupPlanId: string,
    @Body()
    body: ResolveSubjectGroupPlanConflictRequest,
  ): Promise<SubjectGroupPlanConflictResolution> {
    try {
      return await this.resolutionService.resolve(
        request.authenticatedPrincipal,
        subjectGroupPlanId,
        body,
      );
    } catch (error: unknown) {
      if (error instanceof SubjectGroupPlanResolutionValidationError) {
        throw new BadRequestException({
          code: 'SUBJECT_GROUP_PLAN_RESOLUTION_REQUEST_INVALID',
          message: 'Thông tin xử lý xung đột Phụ lục II chưa hợp lệ.',
        });
      }

      if (error instanceof SubjectGroupPlanResolutionForbiddenError) {
        throw new ForbiddenException({
          code: 'SUBJECT_GROUP_PLAN_RESOLUTION_FORBIDDEN',
          message: 'Không có quyền xử lý xung đột của Phụ lục II này.',
        });
      }

      if (error instanceof SubjectGroupPlanResolutionConflictError) {
        throw new ConflictException({
          code: `SUBJECT_GROUP_PLAN_RESOLUTION_${error.reason}`,
          message: 'Không thể áp dụng lựa chọn nguồn canonical cho nhóm này.',
          educationPlanId: error.educationPlanId,
        });
      }

      throw error;
    }
  }
}
