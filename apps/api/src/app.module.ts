import { Module } from '@nestjs/common';

import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AdministrationModule } from './administration/administration.module';
import { AiEducationSuggestionsModule } from './ai-education-suggestions/ai-education-suggestions.module';
import { AuthenticationModule } from './authentication/authentication.module';
import { CurrentContextModule } from './current-context/current-context.module';
import { EducationPlanExportsModule } from './education-plan-exports/education-plan-exports.module';
import { EducationPlansModule } from './education-plans/education-plans.module';
import { DigitalCompetencySuggestionsModule } from './digital-competency-suggestions/digital-competency-suggestions.module';
import { PedagogicalSuggestionsModule } from './pedagogical-suggestions/pedagogical-suggestions.module';
import { SubjectGroupPlansModule } from './subject-group-plans/subject-group-plans.module';

@Module({
  imports: [
    AdministrationModule,
    AiEducationSuggestionsModule,
    AuthenticationModule,
    CurrentContextModule,
    EducationPlansModule,
    EducationPlanExportsModule,
    DigitalCompetencySuggestionsModule,
    PedagogicalSuggestionsModule,
    SubjectGroupPlansModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
