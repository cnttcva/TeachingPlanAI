import type {
  EducationPlanDigitalCompetencyAssignment,
  EducationPlanDigitalCompetencyAssignmentList,
  EducationPlanDigitalCompetencyAssignmentOptionList,
} from '@teaching-plan-ai/contracts';
import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  Delete,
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
// eslint-disable-next-line @typescript-eslint/consistent-type-imports -- NestJS dependency injection requires the runtime class.
import {
  EducationPlanDigitalCompetencyAssignmentComponentInvalidError,
  EducationPlanDigitalCompetencyAssignmentConflictError,
  EducationPlanDigitalCompetencyAssignmentNotFoundError,
  EducationPlanDigitalCompetencyAssignmentPlanFinalizedError,
  EducationPlanDigitalCompetencyAssignmentService,
  EducationPlanDigitalCompetencyAssignmentsNotFoundError,
  EducationPlanDigitalCompetencyAssignmentStaleError,
  EducationPlanDigitalCompetencyAssignmentTargetInvalidError,
  EducationPlanDigitalCompetencyAssignmentValidationError,
} from '../application/education-plan-digital-competency-assignment.service';

function throwAssignmentHttpError(error: unknown): never {
  if (error instanceof EducationPlanDigitalCompetencyAssignmentsNotFoundError) {
    throw new NotFoundException({
      code: 'EDUCATION_PLAN_DIGITAL_COMPETENCY_ASSIGNMENTS_NOT_FOUND',
      message: 'Không tìm thấy kế hoạch giáo dục phù hợp.',
    });
  }

  if (error instanceof EducationPlanDigitalCompetencyAssignmentNotFoundError) {
    throw new NotFoundException({
      code: 'EDUCATION_PLAN_DIGITAL_COMPETENCY_ASSIGNMENT_NOT_FOUND',
      message: 'Không tìm thấy nội dung tích hợp năng lực số phù hợp.',
    });
  }

  if (error instanceof EducationPlanDigitalCompetencyAssignmentValidationError) {
    throw new BadRequestException({
      code: 'EDUCATION_PLAN_DIGITAL_COMPETENCY_ASSIGNMENT_REQUEST_INVALID',
      message: 'Dữ liệu tích hợp năng lực số chưa hợp lệ.',
    });
  }

  if (error instanceof EducationPlanDigitalCompetencyAssignmentComponentInvalidError) {
    throw new BadRequestException({
      code: 'EDUCATION_PLAN_DIGITAL_COMPETENCY_COMPONENT_INVALID',
      message: 'Năng lực số đã chọn không phù hợp với lớp của kế hoạch.',
    });
  }

  if (error instanceof EducationPlanDigitalCompetencyAssignmentPlanFinalizedError) {
    throw new ConflictException({
      code: 'EDUCATION_PLAN_FINALIZED',
      message: 'Kế hoạch đã chốt nên không thể thay đổi nội dung tích hợp.',
    });
  }

  if (error instanceof EducationPlanDigitalCompetencyAssignmentTargetInvalidError) {
    throw new ConflictException({
      code: 'EDUCATION_PLAN_DIGITAL_COMPETENCY_ASSIGNMENT_TARGET_INVALID',
      message: 'Bài học đã thay đổi; vui lòng tải lại kế hoạch trước khi lưu.',
    });
  }

  if (error instanceof EducationPlanDigitalCompetencyAssignmentConflictError) {
    throw new ConflictException({
      code: 'EDUCATION_PLAN_DIGITAL_COMPETENCY_ASSIGNMENT_DUPLICATE',
      message: 'Năng lực số này đã được gán cho bài học.',
    });
  }

  if (error instanceof EducationPlanDigitalCompetencyAssignmentStaleError) {
    throw new ConflictException({
      code: 'EDUCATION_PLAN_DIGITAL_COMPETENCY_ASSIGNMENT_STALE',
      message: 'Nội dung tích hợp đã thay đổi; vui lòng tải lại trước khi tiếp tục.',
    });
  }

  throw error;
}

@Controller('education-plans')
@UseGuards(SessionAuthenticationGuard)
export class EducationPlanDigitalCompetencyAssignmentController {
  constructor(
    private readonly assignmentService: EducationPlanDigitalCompetencyAssignmentService,
  ) {}

  @Get(':id/digital-competency-assignments')
  async listActive(
    @Req() request: AuthenticatedRequest,
    @Param('id') id: string,
  ): Promise<EducationPlanDigitalCompetencyAssignmentList> {
    try {
      return await this.assignmentService.listActive(request.authenticatedPrincipal, id);
    } catch (error: unknown) {
      throwAssignmentHttpError(error);
    }
  }

  @Get(':id/digital-competency-assignments/options')
  async listManualOptions(
    @Req() request: AuthenticatedRequest,
    @Param('id') id: string,
  ): Promise<EducationPlanDigitalCompetencyAssignmentOptionList> {
    try {
      return await this.assignmentService.listManualOptions(request.authenticatedPrincipal, id);
    } catch (error: unknown) {
      throwAssignmentHttpError(error);
    }
  }

  @Post(':id/digital-competency-assignments')
  async createManual(
    @Req() request: AuthenticatedRequest,
    @Param('id') id: string,
    @Body() body: unknown,
  ): Promise<EducationPlanDigitalCompetencyAssignment> {
    try {
      return await this.assignmentService.createManual(request.authenticatedPrincipal, id, body);
    } catch (error: unknown) {
      throwAssignmentHttpError(error);
    }
  }

  @Patch(':id/digital-competency-assignments/:assignmentId')
  async update(
    @Req() request: AuthenticatedRequest,
    @Param('id') id: string,
    @Param('assignmentId') assignmentId: string,
    @Body() body: unknown,
  ): Promise<EducationPlanDigitalCompetencyAssignment> {
    try {
      return await this.assignmentService.update(
        request.authenticatedPrincipal,
        id,
        assignmentId,
        body,
      );
    } catch (error: unknown) {
      throwAssignmentHttpError(error);
    }
  }

  @Delete(':id/digital-competency-assignments/:assignmentId')
  @HttpCode(HttpStatus.OK)
  async remove(
    @Req() request: AuthenticatedRequest,
    @Param('id') id: string,
    @Param('assignmentId') assignmentId: string,
    @Body() body: unknown,
  ): Promise<EducationPlanDigitalCompetencyAssignment> {
    try {
      return await this.assignmentService.remove(
        request.authenticatedPrincipal,
        id,
        assignmentId,
        body,
      );
    } catch (error: unknown) {
      throwAssignmentHttpError(error);
    }
  }
}
