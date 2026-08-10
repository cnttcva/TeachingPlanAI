import { Module } from '@nestjs/common';

import type { EducationPlanDigitalCompetencyRepository } from './application/education-plan-digital-competency.repository-port';
import { EducationPlanDigitalCompetencyService } from './application/education-plan-digital-competency.service';
import { DrizzleEducationPlanDigitalCompetencyRepository } from './infrastructure/drizzle-education-plan-digital-competency.repository';
import { EducationPlanDigitalCompetencyController } from './presentation/education-plan-digital-competency.controller';
import { AuthenticationModule } from '../authentication/authentication.module';
import { DatabaseModule } from '../infrastructure/database/database.module';

const educationPlanDigitalCompetencyRepositoryToken = Symbol(
  'EducationPlanDigitalCompetencyRepository',
);

@Module({
  imports: [AuthenticationModule, DatabaseModule],

  controllers: [EducationPlanDigitalCompetencyController],

  providers: [
    DrizzleEducationPlanDigitalCompetencyRepository,

    {
      provide: educationPlanDigitalCompetencyRepositoryToken,

      useExisting: DrizzleEducationPlanDigitalCompetencyRepository,
    },

    {
      provide: EducationPlanDigitalCompetencyService,

      inject: [educationPlanDigitalCompetencyRepositoryToken],

      useFactory: (repository: EducationPlanDigitalCompetencyRepository) =>
        new EducationPlanDigitalCompetencyService(repository),
    },
  ],

  exports: [EducationPlanDigitalCompetencyService],
})
export class DigitalCompetencySuggestionsModule {}
