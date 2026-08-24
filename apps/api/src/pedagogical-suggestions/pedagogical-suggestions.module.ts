import { parseApiEnvironment } from '@teaching-plan-ai/configuration';
import { Module } from '@nestjs/common';

import { AuthenticationModule } from '../authentication/authentication.module';
import { EducationPlanDigitalCompetencyLessonOpportunityService } from '../digital-competency-suggestions/application/education-plan-digital-competency-lesson-opportunity.service';
import { DigitalCompetencySuggestionsModule } from '../digital-competency-suggestions/digital-competency-suggestions.module';
import { DatabaseModule } from '../infrastructure/database/database.module';
import { DatabaseService } from '../infrastructure/database/database.service';
import { EducationPlanPedagogicalReviewService } from './application/education-plan-pedagogical-review.service';
import { EducationPlanPedagogicalSuggestionOrchestrationService } from './application/education-plan-pedagogical-suggestion-orchestration.service';
import type { SchoolUnitPedagogicalSuggestionGeneratorResolver } from './application/school-unit-pedagogical-suggestion-generator-resolver-port';
import { DatabaseSchoolUnitPedagogicalSuggestionGeneratorResolver } from './infrastructure/database-school-unit-pedagogical-suggestion-generator-resolver';
import { DrizzlePedagogicalReviewRepository } from './infrastructure/drizzle-pedagogical-review.repository';
import { EnvironmentSchoolUnitPedagogicalSuggestionGeneratorResolver } from './infrastructure/environment-school-unit-pedagogical-suggestion-generator-resolver';
import { EducationPlanPedagogicalReviewController } from './presentation/education-plan-pedagogical-review.controller';
import { EducationPlanPedagogicalSuggestionController } from './presentation/education-plan-pedagogical-suggestion.controller';

export const schoolUnitPedagogicalSuggestionGeneratorResolverToken = Symbol(
  'SchoolUnitPedagogicalSuggestionGeneratorResolver',
);

@Module({
  imports: [DatabaseModule, AuthenticationModule, DigitalCompetencySuggestionsModule],

  controllers: [
    EducationPlanPedagogicalReviewController,
    EducationPlanPedagogicalSuggestionController,
  ],

  providers: [
    DrizzlePedagogicalReviewRepository,
    EducationPlanPedagogicalReviewService,
    {
      provide: schoolUnitPedagogicalSuggestionGeneratorResolverToken,

      inject: [DatabaseService],

      useFactory: (
        databaseService: DatabaseService,
      ): SchoolUnitPedagogicalSuggestionGeneratorResolver => {
        const environment = parseApiEnvironment(process.env);

        const environmentFallback = new EnvironmentSchoolUnitPedagogicalSuggestionGeneratorResolver(
          {
            /*
             * Deployment-wide Gemini credentials are strictly
             * Development/Test fallback. Production never uses them.
             */
            allowEnvironmentFallback: process.env['NODE_ENV'] !== 'production',

            apiKey: environment.GEMINI_API_KEY,

            model: environment.GEMINI_MODEL,
          },
        );

        return new DatabaseSchoolUnitPedagogicalSuggestionGeneratorResolver({
          database: databaseService.database,

          credentialEncryptionKeyHex: environment.AI_CREDENTIAL_ENCRYPTION_KEY,

          fallbackResolver: environmentFallback,
        });
      },
    },

    {
      provide: EducationPlanPedagogicalSuggestionOrchestrationService,

      inject: [
        EducationPlanDigitalCompetencyLessonOpportunityService,
        schoolUnitPedagogicalSuggestionGeneratorResolverToken,
      ],

      useFactory: (
        lessonOpportunityService: EducationPlanDigitalCompetencyLessonOpportunityService,

        resolver: SchoolUnitPedagogicalSuggestionGeneratorResolver,
      ) =>
        new EducationPlanPedagogicalSuggestionOrchestrationService(
          lessonOpportunityService,
          resolver,
        ),
    },
  ],
})
export class PedagogicalSuggestionsModule {}
