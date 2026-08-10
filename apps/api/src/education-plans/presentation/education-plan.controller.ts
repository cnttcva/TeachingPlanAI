import type { CreateEducationPlanRequest, EducationPlan } from '@teaching-plan-ai/contracts';
import { BadRequestException, Body, Controller, Get, Post, Req, UseGuards } from '@nestjs/common';
import type { Request } from 'express';

import type { AuthenticatedPrincipal } from '../../authentication/application/authenticated-principal';
import { SessionAuthenticationGuard } from '../../authentication/presentation/session-authentication.guard';
// eslint-disable-next-line @typescript-eslint/consistent-type-imports -- NestJS dependency injection requires the runtime class.
import {
  EducationPlanService,
  EducationPlanValidationError,
} from '../application/education-plan.service';

interface AuthenticatedRequest extends Request {
  readonly authenticatedPrincipal: AuthenticatedPrincipal;
}

@Controller('education-plans')
@UseGuards(SessionAuthenticationGuard)
export class EducationPlanController {
  constructor(private readonly educationPlanService: EducationPlanService) {}

  @Get()
  async list(@Req() request: AuthenticatedRequest): Promise<readonly EducationPlan[]> {
    return await this.educationPlanService.list(request.authenticatedPrincipal);
  }

  @Post()
  async create(
    @Req() request: AuthenticatedRequest,
    @Body() body: CreateEducationPlanRequest,
  ): Promise<EducationPlan> {
    try {
      return await this.educationPlanService.create(request.authenticatedPrincipal, body);
    } catch (error: unknown) {
      if (error instanceof EducationPlanValidationError) {
        throw new BadRequestException({
          code: 'EDUCATION_PLAN_REQUEST_INVALID',
          message: 'Thông tin Kế hoạch giáo dục chưa hợp lệ.',
        });
      }

      throw error;
    }
  }
}
