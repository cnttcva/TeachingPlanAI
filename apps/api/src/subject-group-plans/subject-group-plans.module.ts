import { Module } from '@nestjs/common';

import { AuthenticationModule } from '../authentication/authentication.module';
import { CurrentContextModule } from '../current-context/current-context.module';
import { CurrentContextService } from '../current-context/application/current-context.service';
import { DatabaseModule } from '../infrastructure/database/database.module';
import { SubjectGroupPlanAggregationService } from './application/subject-group-plan-aggregation.service';
import { SubjectGroupPlanResolutionService } from './application/subject-group-plan-resolution.service';
import { SubjectGroupPlanSourceService } from './application/subject-group-plan-source.service';
import { SubjectGroupPlanService } from './application/subject-group-plan.service';
import { DrizzleSubjectGroupPlanAggregationRepository } from './infrastructure/drizzle-subject-group-plan-aggregation.repository';
import { DrizzleSubjectGroupPlanResolutionRepository } from './infrastructure/drizzle-subject-group-plan-resolution.repository';
import { DrizzleSubjectGroupPlanSourceRepository } from './infrastructure/drizzle-subject-group-plan-source.repository';
import { DrizzleSubjectGroupPlanRepository } from './infrastructure/drizzle-subject-group-plan.repository';
import { SubjectGroupPlanAggregationController } from './presentation/subject-group-plan-aggregation.controller';
import { SubjectGroupPlanResolutionController } from './presentation/subject-group-plan-resolution.controller';
import { SubjectGroupPlanSourceController } from './presentation/subject-group-plan-source.controller';
import { SubjectGroupPlanController } from './presentation/subject-group-plan.controller';

@Module({
  imports: [AuthenticationModule, CurrentContextModule, DatabaseModule],
  controllers: [
    SubjectGroupPlanController,
    SubjectGroupPlanSourceController,
    SubjectGroupPlanAggregationController,
    SubjectGroupPlanResolutionController,
  ],
  providers: [
    DrizzleSubjectGroupPlanRepository,
    DrizzleSubjectGroupPlanSourceRepository,
    DrizzleSubjectGroupPlanAggregationRepository,
    DrizzleSubjectGroupPlanResolutionRepository,
    {
      provide: SubjectGroupPlanService,
      inject: [DrizzleSubjectGroupPlanRepository, CurrentContextService],
      useFactory: (
        repository: DrizzleSubjectGroupPlanRepository,
        currentContextService: CurrentContextService,
      ): SubjectGroupPlanService => new SubjectGroupPlanService(repository, currentContextService),
    },
    {
      provide: SubjectGroupPlanSourceService,
      inject: [DrizzleSubjectGroupPlanSourceRepository, CurrentContextService],
      useFactory: (
        repository: DrizzleSubjectGroupPlanSourceRepository,
        currentContextService: CurrentContextService,
      ): SubjectGroupPlanSourceService =>
        new SubjectGroupPlanSourceService(repository, currentContextService),
    },
    {
      provide: SubjectGroupPlanAggregationService,
      inject: [DrizzleSubjectGroupPlanAggregationRepository, CurrentContextService],
      useFactory: (
        repository: DrizzleSubjectGroupPlanAggregationRepository,
        currentContextService: CurrentContextService,
      ): SubjectGroupPlanAggregationService =>
        new SubjectGroupPlanAggregationService(repository, currentContextService),
    },
    {
      provide: SubjectGroupPlanResolutionService,
      inject: [DrizzleSubjectGroupPlanResolutionRepository, CurrentContextService],
      useFactory: (
        repository: DrizzleSubjectGroupPlanResolutionRepository,
        currentContextService: CurrentContextService,
      ): SubjectGroupPlanResolutionService =>
        new SubjectGroupPlanResolutionService(repository, currentContextService),
    },
  ],
})
export class SubjectGroupPlansModule {}
