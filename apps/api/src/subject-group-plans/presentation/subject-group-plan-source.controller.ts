import type {
  SubjectGroupPlanWorkspaceContext,
  SubjectGroupPl3SourceCandidate,
} from '@teaching-plan-ai/contracts';
import {
  BadRequestException,
  Controller,
  ForbiddenException,
  Get,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { Request } from 'express';

import type { AuthenticatedPrincipal } from '../../authentication/application/authenticated-principal';
import { SessionAuthenticationGuard } from '../../authentication/presentation/session-authentication.guard';
// eslint-disable-next-line @typescript-eslint/consistent-type-imports -- NestJS dependency injection requires the runtime class.
import {
  SubjectGroupPlanSourceForbiddenError,
  SubjectGroupPlanSourceService,
  SubjectGroupPlanSourceValidationError,
} from '../application/subject-group-plan-source.service';

interface AuthenticatedRequest extends Request {
  readonly authenticatedPrincipal: AuthenticatedPrincipal;
}

@Controller('subject-group-plans')
@UseGuards(SessionAuthenticationGuard)
export class SubjectGroupPlanSourceController {
  constructor(private readonly subjectGroupPlanSourceService: SubjectGroupPlanSourceService) {}

  @Get('workspace-context')
  async readWorkspaceContext(
    @Req() request: AuthenticatedRequest,
    @Query('academicYear') academicYear: string | undefined,
  ): Promise<SubjectGroupPlanWorkspaceContext> {
    if (academicYear === undefined) {
      throw new BadRequestException({
        code: 'SUBJECT_GROUP_PLAN_WORKSPACE_CONTEXT_REQUEST_INVALID',
        message: 'Thiếu thông tin năm học.',
      });
    }

    try {
      return await this.subjectGroupPlanSourceService.readWorkspaceContext(
        request.authenticatedPrincipal,
        academicYear,
      );
    } catch (error: unknown) {
      if (error instanceof SubjectGroupPlanSourceValidationError) {
        throw new BadRequestException({
          code: 'SUBJECT_GROUP_PLAN_WORKSPACE_CONTEXT_REQUEST_INVALID',
          message: 'Thông tin năm học chưa hợp lệ.',
        });
      }

      if (error instanceof SubjectGroupPlanSourceForbiddenError) {
        throw new ForbiddenException({
          code: 'SUBJECT_GROUP_PLAN_WORKSPACE_CONTEXT_FORBIDDEN',
          message: 'Không tìm thấy tổ chuyên môn đang hoạt động mà tài khoản được quyền quản lý.',
        });
      }

      throw error;
    }
  }

  @Get('source-candidates')
  async listSourceCandidates(
    @Req() request: AuthenticatedRequest,
    @Query('subjectGroupId') subjectGroupId: string | undefined,
    @Query('academicYear') academicYear: string | undefined,
  ): Promise<readonly SubjectGroupPl3SourceCandidate[]> {
    if (subjectGroupId === undefined || academicYear === undefined) {
      throw new BadRequestException({
        code: 'SUBJECT_GROUP_PLAN_SOURCE_REQUEST_INVALID',
        message: 'Thiếu thông tin tổ chuyên môn hoặc năm học.',
      });
    }

    try {
      return await this.subjectGroupPlanSourceService.listFinalizedCandidates(
        request.authenticatedPrincipal,
        subjectGroupId,
        academicYear,
      );
    } catch (error: unknown) {
      if (error instanceof SubjectGroupPlanSourceValidationError) {
        throw new BadRequestException({
          code: 'SUBJECT_GROUP_PLAN_SOURCE_REQUEST_INVALID',
          message: 'Thông tin truy vấn nguồn Phụ lục III chưa hợp lệ.',
        });
      }

      if (error instanceof SubjectGroupPlanSourceForbiddenError) {
        throw new ForbiddenException({
          code: 'SUBJECT_GROUP_PLAN_SOURCE_FORBIDDEN',
          message: 'Không có quyền truy cập nguồn Phụ lục III của tổ chuyên môn này.',
        });
      }

      throw error;
    }
  }
}
