import type { EducationPlanDigitalCompetencyAssignmentList } from '@teaching-plan-ai/contracts';
import {
  Controller,
  Get,
  NotFoundException,
  Param,
  Req,
  UseGuards,
} from '@nestjs/common';

import { SessionAuthenticationGuard } from '../../authentication/presentation/session-authentication.guard';
// eslint-disable-next-line @typescript-eslint/consistent-type-imports -- NestJS dependency injection requires the runtime class.
import {
  EducationPlanDigitalCompetencyAssignmentService,
  EducationPlanDigitalCompetencyAssignmentsNotFoundError,
} from '../application/education-plan-digital-competency-assignment.service';
import type { AuthenticatedRequest } from '../../authentication/presentation/session-authentication.guard';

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
      if (error instanceof EducationPlanDigitalCompetencyAssignmentsNotFoundError) {
        throw new NotFoundException({
          code: 'EDUCATION_PLAN_DIGITAL_COMPETENCY_ASSIGNMENTS_NOT_FOUND',
          message: 'Không tìm thấy kế hoạch giáo dục phù hợp.',
        });
      }

      throw error;
    }
  }
}
