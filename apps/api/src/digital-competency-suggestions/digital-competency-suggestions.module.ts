import { Module } from '@nestjs/common';

import type { EducationPlanDigitalCompetencyAssignmentRepository } from './application/education-plan-digital-competency-assignment.repository-port';
import { EducationPlanDigitalCompetencyAssignmentService } from './application/education-plan-digital-competency-assignment.service';
import type { EducationPlanDigitalCompetencyLessonOpportunityRepository } from './application/education-plan-digital-competency-lesson-opportunity.repository-port';
import { EducationPlanDigitalCompetencyLessonOpportunityService } from './application/education-plan-digital-competency-lesson-opportunity.service';
import type { EducationPlanDigitalCompetencyRepository } from './application/education-plan-digital-competency.repository-port';
import { EducationPlanDigitalCompetencyService } from './application/education-plan-digital-competency.service';
import { DrizzleEducationPlanDigitalCompetencyAssignmentRepository } from './infrastructure/drizzle-education-plan-digital-competency-assignment.repository';
import { DrizzleEducationPlanDigitalCompetencyRepository } from './infrastructure/drizzle-education-plan-digital-competency.repository';
import { EducationPlanDigitalCompetencyAssignmentController } from './presentation/education-plan-digital-competency-assignment.controller';
import { EducationPlanDigitalCompetencyController } from './presentation/education-plan-digital-competency.controller';
import { AuthenticationModule } from '../authentication/authentication.module';
import { DatabaseModule } from '../infrastructure/database/database.module';

const educationPlanDigitalCompetencyAssignmentRepositoryToken = Symbol(
  'EducationPlanDigitalCompetencyAssignmentRepository',
);

const educationPlanDigitalCompetencyRepositoryToken = Symbol(
  'EducationPlanDigitalCompetencyRepository',
);

@Module({
  imports: [AuthenticationModule, DatabaseModule],

  controllers: [
    EducationPlanDigitalCompetencyController,
    EducationPlanDigitalCompetencyAssignmentController,
  ],

  providers: [
    DrizzleEducationPlanDigitalCompetencyRepository,
    DrizzleEducationPlanDigitalCompetencyAssignmentRepository,

    {
      provide: educationPlanDigitalCompetencyAssignmentRepositoryToken,
      useExisting: DrizzleEducationPlanDigitalCompetencyAssignmentRepository,
    },

    {
      provide: educationPlanDigitalCompetencyRepositoryToken,
      useExisting: DrizzleEducationPlanDigitalCompetencyRepository,
    },

    {
      provide: EducationPlanDigitalCompetencyAssignmentService,
      inject: [educationPlanDigitalCompetencyAssignmentRepositoryToken],
      useFactory: (repository: EducationPlanDigitalCompetencyAssignmentRepository) =>
        new EducationPlanDigitalCompetencyAssignmentService(repository),
    },

    {
      provide: EducationPlanDigitalCompetencyLessonOpportunityService,
      inject: [educationPlanDigitalCompetencyRepositoryToken],
      useFactory: (repository: EducationPlanDigitalCompetencyLessonOpportunityRepository) =>
        new EducationPlanDigitalCompetencyLessonOpportunityService(repository),
    },

    {
      provide: EducationPlanDigitalCompetencyService,
      inject: [educationPlanDigitalCompetencyRepositoryToken],
      useFactory: (repository: EducationPlanDigitalCompetencyRepository) =>
        new EducationPlanDigitalCompetencyService(repository),
    },
  ],

  exports: [
    EducationPlanDigitalCompetencyService,
    EducationPlanDigitalCompetencyAssignmentService,
    EducationPlanDigitalCompetencyLessonOpportunityService,
  ],
})
export class DigitalCompetencySuggestionsModule {}
