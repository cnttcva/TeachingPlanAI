import type { AuthenticatedPrincipal } from '../../authentication/application/authenticated-principal';
import type { EducationPlanDashboardRepository } from './education-plan-dashboard.repository-port';

export interface EducationPlanDashboardSummary {
  readonly finalizedEducationPlanCount: number;
}

export class EducationPlanDashboardService {
  constructor(private readonly repository: EducationPlanDashboardRepository) {}

  async readSummary(
    principal: AuthenticatedPrincipal,
  ): Promise<EducationPlanDashboardSummary> {
    const finalizedEducationPlanCount =
      await this.repository.countCurrentFinalizedBySchoolUnit({
        schoolUnitId: principal.schoolUnitId,
      });

    if (
      !Number.isInteger(finalizedEducationPlanCount) ||
      finalizedEducationPlanCount < 0
    ) {
      throw new Error('Education Plan dashboard count is invalid.');
    }

    return {
      finalizedEducationPlanCount,
    };
  }
}
