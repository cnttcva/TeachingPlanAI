import { Module } from '@nestjs/common';

import { AuthenticationModule } from '../authentication/authentication.module';
import { DatabaseModule } from '../infrastructure/database/database.module';
import { EducationPlanService } from './application/education-plan.service';
import { DrizzleEducationPlanRepository } from './infrastructure/drizzle-education-plan.repository';
import { MammothDocxTextExtractor } from './infrastructure/mammoth-docx-text-extractor';
import { EducationPlanController } from './presentation/education-plan.controller';

@Module({
  imports: [AuthenticationModule, DatabaseModule],
  controllers: [EducationPlanController],
  providers: [
    DrizzleEducationPlanRepository,
    MammothDocxTextExtractor,
    {
      provide: EducationPlanService,
      inject: [DrizzleEducationPlanRepository, MammothDocxTextExtractor],
      useFactory: (
        repository: DrizzleEducationPlanRepository,
        documentTextExtractor: MammothDocxTextExtractor,
      ): EducationPlanService => new EducationPlanService(repository, documentTextExtractor),
    },
  ],
})
export class EducationPlansModule {}
