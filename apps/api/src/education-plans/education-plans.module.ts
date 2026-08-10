import { Module } from '@nestjs/common';

import { AuthenticationModule } from '../authentication/authentication.module';
import { DatabaseModule } from '../infrastructure/database/database.module';
import { EducationPlanService } from './application/education-plan.service';
import { DrizzleEducationPlanRepository } from './infrastructure/drizzle-education-plan.repository';
import { EducationPlanController } from './presentation/education-plan.controller';

@Module({
  imports: [AuthenticationModule, DatabaseModule],
  controllers: [EducationPlanController],
  providers: [
    DrizzleEducationPlanRepository,
    {
      provide: EducationPlanService,
      inject: [DrizzleEducationPlanRepository],
      useFactory: (repository: DrizzleEducationPlanRepository): EducationPlanService =>
        new EducationPlanService(repository),
    },
  ],
})
export class EducationPlansModule {}
