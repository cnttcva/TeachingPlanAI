import type {
  AddSubjectGroupPlanSourceRequest,
  CreateSubjectGroupPlanRequest,
  SubjectGroupPlan,
  SubjectGroupPlanDetail,
  SubjectGroupPlanPl1RequirementSuggestionsSnapshot,
  SubjectGroupPlanSource,
  SubjectGroupPlanStructuredContentSnapshot,
  UpdateSubjectGroupPlanStructuredContentRequest,
} from '@teaching-plan-ai/contracts';
import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  ForbiddenException,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { Request } from 'express';

import type { AuthenticatedPrincipal } from '../../authentication/application/authenticated-principal';
import { SessionAuthenticationGuard } from '../../authentication/presentation/session-authentication.guard';
// eslint-disable-next-line @typescript-eslint/consistent-type-imports -- NestJS dependency injection requires the runtime class.
import {
  SubjectGroupPlanConflictError,
  SubjectGroupPlanForbiddenError,
  SubjectGroupPlanService,
  SubjectGroupPlanValidationError,
} from '../application/subject-group-plan.service';

interface AuthenticatedRequest extends Request {
  readonly authenticatedPrincipal: AuthenticatedPrincipal;
}

function mapConflict(error: SubjectGroupPlanConflictError): ConflictException {
  switch (error.reason) {
    case 'PLAN_ALREADY_EXISTS':
      return new ConflictException({
        code: 'SUBJECT_GROUP_PLAN_ALREADY_EXISTS',
        message: 'Tổ chuyên môn đã có Phụ lục I cho năm học này.',
      });

    case 'PLAN_NOT_DRAFT':
      return new ConflictException({
        code: 'SUBJECT_GROUP_PLAN_NOT_DRAFT',
        message: 'Chỉ Phụ lục I ở trạng thái DRAFT mới được cập nhật nguồn.',
      });

    case 'SOURCE_NOT_ELIGIBLE':
      return new ConflictException({
        code: 'SUBJECT_GROUP_PLAN_SOURCE_NOT_ELIGIBLE',
        message: 'Phụ lục III không còn đủ điều kiện làm nguồn cho Phụ lục I này.',
      });

    case 'SOURCE_ALREADY_ADDED':
      return new ConflictException({
        code: 'SUBJECT_GROUP_PLAN_SOURCE_ALREADY_ADDED',
        message: 'Phụ lục III này đã được thêm vào Phụ lục I.',
      });
    case 'PLAN_INCOMPLETE':
      return new ConflictException({
        code: 'SUBJECT_GROUP_PLAN_FINALIZATION_INCOMPLETE',
        message:
          'Phụ lục I cần có ít nhất một nguồn Phụ lục III và nội dung đã lưu trước khi chốt.',
      });

    case 'PLAN_CHANGED':
      return new ConflictException({
        code: 'SUBJECT_GROUP_PLAN_CHANGED',
        message: 'Phụ lục I đã thay đổi trong lúc chốt. Hãy tải lại dữ liệu trước khi thử lại.',
      });
  }
}

@Controller('subject-group-plans')
@UseGuards(SessionAuthenticationGuard)
export class SubjectGroupPlanController {
  constructor(private readonly subjectGroupPlanService: SubjectGroupPlanService) {}

  @Get(':subjectGroupPlanId/detail')
  async readDetail(
    @Req() request: AuthenticatedRequest,
    @Param('subjectGroupPlanId')
    subjectGroupPlanId: string,
  ): Promise<SubjectGroupPlanDetail> {
    try {
      return await this.subjectGroupPlanService.readDetail(
        request.authenticatedPrincipal,
        subjectGroupPlanId,
      );
    } catch (error: unknown) {
      if (error instanceof SubjectGroupPlanValidationError) {
        throw new BadRequestException({
          code: 'SUBJECT_GROUP_PLAN_REQUEST_INVALID',
          message: 'Thông tin Phụ lục I chưa hợp lệ.',
        });
      }

      if (error instanceof SubjectGroupPlanForbiddenError) {
        throw new ForbiddenException({
          code: 'SUBJECT_GROUP_PLAN_FORBIDDEN',
          message: 'Không có quyền truy cập Phụ lục I của tổ chuyên môn này.',
        });
      }

      throw error;
    }
  }

  @Get(':subjectGroupPlanId/structured-content')
  async getStructuredContent(
    @Req() request: AuthenticatedRequest,
    @Param('subjectGroupPlanId')
    subjectGroupPlanId: string,
  ): Promise<SubjectGroupPlanStructuredContentSnapshot> {
    try {
      return await this.subjectGroupPlanService.getStructuredContent(
        request.authenticatedPrincipal,
        subjectGroupPlanId,
      );
    } catch (error: unknown) {
      if (error instanceof SubjectGroupPlanValidationError) {
        throw new BadRequestException({
          code: 'SUBJECT_GROUP_PLAN_STRUCTURED_CONTENT_REQUEST_INVALID',
          message: 'Thông tin nội dung Phụ lục I chưa hợp lệ.',
        });
      }

      if (error instanceof SubjectGroupPlanForbiddenError) {
        throw new ForbiddenException({
          code: 'SUBJECT_GROUP_PLAN_STRUCTURED_CONTENT_FORBIDDEN',
          message: 'Không có quyền truy cập nội dung Phụ lục I này.',
        });
      }

      throw error;
    }
  }

  @Post(':subjectGroupPlanId/pl1-requirement-suggestions')
  async getPl1RequirementSuggestions(
    @Req() request: AuthenticatedRequest,
    @Param('subjectGroupPlanId')
    subjectGroupPlanId: string,
    @Body()
    body: UpdateSubjectGroupPlanStructuredContentRequest,
  ): Promise<SubjectGroupPlanPl1RequirementSuggestionsSnapshot> {
    try {
      return await this.subjectGroupPlanService.getPl1RequirementSuggestions(
        request.authenticatedPrincipal,
        subjectGroupPlanId,
        body,
      );
    } catch (error: unknown) {
      if (error instanceof SubjectGroupPlanValidationError) {
        throw new BadRequestException({
          code: 'SUBJECT_GROUP_PLAN_PL1_REQUIREMENT_SUGGESTIONS_REQUEST_INVALID',
          message: 'Thông tin truy vấn gợi ý Yêu cầu cần đạt chưa hợp lệ.',
        });
      }

      if (error instanceof SubjectGroupPlanForbiddenError) {
        throw new ForbiddenException({
          code: 'SUBJECT_GROUP_PLAN_PL1_REQUIREMENT_SUGGESTIONS_FORBIDDEN',
          message: 'Không có quyền truy cập gợi ý Yêu cầu cần đạt của Phụ lục I này.',
        });
      }

      throw error;
    }
  }
  @Patch(':subjectGroupPlanId/structured-content')
  async updateStructuredContent(
    @Req() request: AuthenticatedRequest,
    @Param('subjectGroupPlanId')
    subjectGroupPlanId: string,
    @Body()
    body: UpdateSubjectGroupPlanStructuredContentRequest,
  ): Promise<SubjectGroupPlanStructuredContentSnapshot> {
    try {
      return await this.subjectGroupPlanService.updateStructuredContent(
        request.authenticatedPrincipal,
        subjectGroupPlanId,
        body,
      );
    } catch (error: unknown) {
      if (error instanceof SubjectGroupPlanValidationError) {
        throw new BadRequestException({
          code: 'SUBJECT_GROUP_PLAN_STRUCTURED_CONTENT_REQUEST_INVALID',
          message: 'Thông tin nội dung Phụ lục I chưa hợp lệ.',
        });
      }

      if (error instanceof SubjectGroupPlanForbiddenError) {
        throw new ForbiddenException({
          code: 'SUBJECT_GROUP_PLAN_STRUCTURED_CONTENT_FORBIDDEN',
          message: 'Không có quyền cập nhật nội dung Phụ lục I này.',
        });
      }

      if (error instanceof SubjectGroupPlanConflictError && error.reason === 'PLAN_NOT_DRAFT') {
        throw new ConflictException({
          code: 'SUBJECT_GROUP_PLAN_NOT_DRAFT',
          message: 'Chỉ Phụ lục I ở trạng thái DRAFT mới được cập nhật nội dung.',
        });
      }

      throw error;
    }
  }

  @Post()
  async createDraft(
    @Req() request: AuthenticatedRequest,
    @Body()
    body: Partial<CreateSubjectGroupPlanRequest> | undefined,
  ): Promise<SubjectGroupPlan> {
    if (
      body === undefined ||
      typeof body.subjectGroupId !== 'string' ||
      typeof body.academicYear !== 'string'
    ) {
      throw new BadRequestException({
        code: 'SUBJECT_GROUP_PLAN_REQUEST_INVALID',
        message: 'Thiếu hoặc sai thông tin tổ chuyên môn, năm học.',
      });
    }

    try {
      return await this.subjectGroupPlanService.createDraft(
        request.authenticatedPrincipal,
        body.subjectGroupId,
        body.academicYear,
      );
    } catch (error: unknown) {
      if (error instanceof SubjectGroupPlanValidationError) {
        throw new BadRequestException({
          code: 'SUBJECT_GROUP_PLAN_REQUEST_INVALID',
          message: 'Thông tin tạo Phụ lục I chưa hợp lệ.',
        });
      }

      if (error instanceof SubjectGroupPlanForbiddenError) {
        throw new ForbiddenException({
          code: 'SUBJECT_GROUP_PLAN_FORBIDDEN',
          message: 'Không có quyền quản lý Phụ lục I của tổ chuyên môn này.',
        });
      }

      if (error instanceof SubjectGroupPlanConflictError) {
        throw mapConflict(error);
      }

      throw error;
    }
  }

  @Post(':subjectGroupPlanId/sources')
  async addSource(
    @Req() request: AuthenticatedRequest,
    @Param('subjectGroupPlanId')
    subjectGroupPlanId: string,
    @Body()
    body: Partial<AddSubjectGroupPlanSourceRequest> | undefined,
  ): Promise<SubjectGroupPlanSource> {
    if (body === undefined || typeof body.educationPlanId !== 'string') {
      throw new BadRequestException({
        code: 'SUBJECT_GROUP_PLAN_SOURCE_REQUEST_INVALID',
        message: 'Thiếu hoặc sai thông tin Phụ lục III nguồn.',
      });
    }

    try {
      return await this.subjectGroupPlanService.addSource(
        request.authenticatedPrincipal,
        subjectGroupPlanId,
        body.educationPlanId,
      );
    } catch (error: unknown) {
      if (error instanceof SubjectGroupPlanValidationError) {
        throw new BadRequestException({
          code: 'SUBJECT_GROUP_PLAN_SOURCE_REQUEST_INVALID',
          message: 'Thông tin nguồn Phụ lục III chưa hợp lệ.',
        });
      }

      if (error instanceof SubjectGroupPlanForbiddenError) {
        throw new ForbiddenException({
          code: 'SUBJECT_GROUP_PLAN_FORBIDDEN',
          message: 'Không có quyền quản lý Phụ lục I của tổ chuyên môn này.',
        });
      }

      if (error instanceof SubjectGroupPlanConflictError) {
        throw mapConflict(error);
      }

      throw error;
    }
  }
  @Post(':subjectGroupPlanId/finalize')
  @HttpCode(HttpStatus.OK)
  async finalize(
    @Req() request: AuthenticatedRequest,
    @Param('subjectGroupPlanId')
    subjectGroupPlanId: string,
  ): Promise<SubjectGroupPlan> {
    try {
      return await this.subjectGroupPlanService.finalize(
        request.authenticatedPrincipal,
        subjectGroupPlanId,
      );
    } catch (error: unknown) {
      if (error instanceof SubjectGroupPlanValidationError) {
        throw new BadRequestException({
          code: 'SUBJECT_GROUP_PLAN_FINALIZATION_REQUEST_INVALID',
          message: 'Thông tin chốt Phụ lục I chưa hợp lệ.',
        });
      }

      if (error instanceof SubjectGroupPlanForbiddenError) {
        throw new ForbiddenException({
          code: 'SUBJECT_GROUP_PLAN_FINALIZATION_FORBIDDEN',
          message: 'Không có quyền chốt Phụ lục I của tổ chuyên môn này.',
        });
      }

      if (error instanceof SubjectGroupPlanConflictError) {
        throw mapConflict(error);
      }

      throw error;
    }
  }
}
