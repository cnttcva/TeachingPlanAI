import { Module } from '@nestjs/common';

import { AuthenticationModule } from '../authentication/authentication.module';
import { DatabaseModule } from '../infrastructure/database/database.module';
import { EducationPlanAiEducationService } from './application/education-plan-ai-education.service';
import { EducationPlanAiEducationController } from './presentation/education-plan-ai-education.controller';

@Module({
  imports: [AuthenticationModule, DatabaseModule],
  controllers: [EducationPlanAiEducationController],
  providers: [EducationPlanAiEducationService],
  exports: [EducationPlanAiEducationService],
})
export class AiEducationSuggestionsModule {}
