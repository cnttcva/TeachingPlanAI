import { Controller, Get, Req, UseGuards } from '@nestjs/common';
import type { Request } from 'express';

import type { AuthenticatedPrincipal } from '../../authentication/application/authenticated-principal';
import { SessionAuthenticationGuard } from '../../authentication/presentation/session-authentication.guard';
// eslint-disable-next-line @typescript-eslint/consistent-type-imports -- NestJS dependency injection requires the runtime class.
import {
  EducationPlanDashboardService,
  type EducationPlanDashboardSummary,
} from '../application/education-plan-dashboard.service';

interface AuthenticatedRequest extends Request {
  readonly authenticatedPrincipal: AuthenticatedPrincipal;
}

@Controller('education-plan-dashboard')
@UseGuards(SessionAuthenticationGuard)
export class EducationPlanDashboardController {
  constructor(private readonly service: EducationPlanDashboardService) {}

  @Get('summary')
  async readSummary(
    @Req() request: AuthenticatedRequest,
  ): Promise<EducationPlanDashboardSummary> {
    return await this.service.readSummary(request.authenticatedPrincipal);
  }
}
