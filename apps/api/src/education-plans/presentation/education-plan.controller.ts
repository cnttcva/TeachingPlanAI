import type {
  CreateEducationPlanRequest,
  EducationPlan,
  EducationPlanDetail,
  UpdateEducationPlanContentRequest,
} from '@teaching-plan-ai/contracts';
import {
  BadRequestException,
  Body,
  Controller,
  Get,
  NotFoundException,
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
  EducationPlanNotFoundError,
  EducationPlanService,
  EducationPlanValidationError,
} from '../application/education-plan.service';

interface AuthenticatedRequest extends Request {
  readonly authenticatedPrincipal: AuthenticatedPrincipal;
}

function throwHttpApplicationError(error: unknown): never {
  if (error instanceof EducationPlanValidationError) {
    throw new BadRequestException({
      code: 'EDUCATION_PLAN_REQUEST_INVALID',
      message: 'Thông tin Kế hoạch giáo dục chưa hợp lệ.',
    });
  }

  if (error instanceof EducationPlanNotFoundError) {
    throw new NotFoundException({
      code: 'EDUCATION_PLAN_NOT_FOUND',
      message: 'Không tìm thấy Kế hoạch giáo dục.',
    });
  }

  throw error;
}

@Controller('education-plans')
@UseGuards(SessionAuthenticationGuard)
export class EducationPlanController {
  constructor(private readonly educationPlanService: EducationPlanService) {}

  @Get()
  async list(@Req() request: AuthenticatedRequest): Promise<readonly EducationPlan[]> {
    return await this.educationPlanService.list(request.authenticatedPrincipal);
  }

  @Get(':id')
  async getById(
    @Req() request: AuthenticatedRequest,
    @Param('id') id: string,
  ): Promise<EducationPlanDetail> {
    try {
      return await this.educationPlanService.getById(request.authenticatedPrincipal, id);
    } catch (error: unknown) {
      return throwHttpApplicationError(error);
    }
  }

  @Post()
  async create(
    @Req() request: AuthenticatedRequest,
    @Body() body: CreateEducationPlanRequest,
  ): Promise<EducationPlan> {
    try {
      return await this.educationPlanService.create(request.authenticatedPrincipal, body);
    } catch (error: unknown) {
      return throwHttpApplicationError(error);
    }
  }

  @Patch(':id/content')
  async updateContent(
    @Req() request: AuthenticatedRequest,
    @Param('id') id: string,
    @Body() body: UpdateEducationPlanContentRequest,
  ): Promise<EducationPlanDetail> {
    try {
      return await this.educationPlanService.updateContent(
        request.authenticatedPrincipal,
        id,
        body,
      );
    } catch (error: unknown) {
      return throwHttpApplicationError(error);
    }
  }
}
