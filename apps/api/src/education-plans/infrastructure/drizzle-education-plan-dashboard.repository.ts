import { countCurrentFinalizedEducationPlanLineagesBySchoolUnit } from '@teaching-plan-ai/database';
import { Injectable } from '@nestjs/common';

import type { EducationPlanDashboardRepository } from '../application/education-plan-dashboard.repository-port';
// eslint-disable-next-line @typescript-eslint/consistent-type-imports -- NestJS dependency injection requires the runtime class.
import { DatabaseService } from '../../infrastructure/database/database.service';

@Injectable()
export class DrizzleEducationPlanDashboardRepository
  implements EducationPlanDashboardRepository
{
  constructor(private readonly databaseService: DatabaseService) {}

  async countCurrentFinalizedBySchoolUnit(input: {
    readonly schoolUnitId: string;
  }): Promise<number> {
    return await countCurrentFinalizedEducationPlanLineagesBySchoolUnit(
      this.databaseService.database,
      input,
    );
  }
}
