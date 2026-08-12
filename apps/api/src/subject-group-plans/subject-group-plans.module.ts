import { Module } from '@nestjs/common';

import { AuthenticationModule } from '../authentication/authentication.module';
import { CurrentContextModule } from '../current-context/current-context.module';
import { CurrentContextService } from '../current-context/application/current-context.service';
import { DatabaseModule } from '../infrastructure/database/database.module';
import { SubjectGroupPlanSourceService } from './application/subject-group-plan-source.service';
import { DrizzleSubjectGroupPlanSourceRepository } from './infrastructure/drizzle-subject-group-plan-source.repository';
import { SubjectGroupPlanSourceController } from './presentation/subject-group-plan-source.controller';

@Module({
  imports: [AuthenticationModule, CurrentContextModule, DatabaseModule],
  controllers: [SubjectGroupPlanSourceController],
  providers: [
    DrizzleSubjectGroupPlanSourceRepository,
    {
      provide: SubjectGroupPlanSourceService,
      inject: [DrizzleSubjectGroupPlanSourceRepository, CurrentContextService],
      useFactory: (
        repository: DrizzleSubjectGroupPlanSourceRepository,
        currentContextService: CurrentContextService,
      ): SubjectGroupPlanSourceService =>
        new SubjectGroupPlanSourceService(repository, currentContextService),
    },
  ],
})
export class SubjectGroupPlansModule {}
