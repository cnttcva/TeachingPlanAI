import { Module } from '@nestjs/common';

import { AuthenticationModule } from '../authentication/authentication.module';
import { CurrentContextModule } from '../current-context/current-context.module';
import { CurrentContextService } from '../current-context/application/current-context.service';
import { DatabaseModule } from '../infrastructure/database/database.module';
import { EducationPlanDashboardService } from './application/education-plan-dashboard.service';
import { EducationPlanRevisionService } from './application/education-plan-revision.service';
import { EducationPlanService } from './application/education-plan.service';
import { DrizzleEducationPlanDashboardRepository } from './infrastructure/drizzle-education-plan-dashboard.repository';
import { DrizzleEducationPlanRepository } from './infrastructure/drizzle-education-plan.repository';
import { DrizzleEducationPlanRevisionRepository } from './infrastructure/drizzle-education-plan-revision.repository';
import { MammothDocxTextExtractor } from './infrastructure/mammoth-docx-text-extractor';
import { EducationPlanDashboardController } from './presentation/education-plan-dashboard.controller';
import { EducationPlanRevisionController } from './presentation/education-plan-revision.controller';
import { EducationPlanController } from './presentation/education-plan.controller';

@Module({
  imports: [AuthenticationModule, CurrentContextModule, DatabaseModule],
  controllers: [
    EducationPlanController,
    EducationPlanDashboardController,
    EducationPlanRevisionController,
  ],
  providers: [
    DrizzleEducationPlanDashboardRepository,
    DrizzleEducationPlanRepository,
    DrizzleEducationPlanRevisionRepository,
    MammothDocxTextExtractor,
    {
      provide: EducationPlanService,
      inject: [DrizzleEducationPlanRepository, MammothDocxTextExtractor],
      useFactory: (
        repository: DrizzleEducationPlanRepository,
        documentTextExtractor: MammothDocxTextExtractor,
      ): EducationPlanService => new EducationPlanService(repository, documentTextExtractor),
    },
    {
      provide: EducationPlanDashboardService,
      inject: [DrizzleEducationPlanDashboardRepository],
      useFactory: (
        repository: DrizzleEducationPlanDashboardRepository,
      ): EducationPlanDashboardService => new EducationPlanDashboardService(repository),
    },
    {
      provide: EducationPlanRevisionService,
      inject: [DrizzleEducationPlanRevisionRepository, CurrentContextService],
      useFactory: (
        repository: DrizzleEducationPlanRevisionRepository,
        currentContextService: CurrentContextService,
      ): EducationPlanRevisionService =>
        new EducationPlanRevisionService(repository, currentContextService),
    },
  ],
})
export class EducationPlansModule {}
