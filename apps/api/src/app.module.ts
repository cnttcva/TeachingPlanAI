import { Module } from '@nestjs/common';

import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AuthenticationModule } from './authentication/authentication.module';
import { CurrentContextModule } from './current-context/current-context.module';
import { EducationPlansModule } from './education-plans/education-plans.module';
import { DigitalCompetencySuggestionsModule } from './digital-competency-suggestions/digital-competency-suggestions.module';

@Module({
  imports: [
    AuthenticationModule,
    CurrentContextModule,
    EducationPlansModule,
    DigitalCompetencySuggestionsModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
