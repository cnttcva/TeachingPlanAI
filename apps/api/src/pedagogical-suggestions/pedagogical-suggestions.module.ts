import { Module } from '@nestjs/common';

import { AuthenticationModule } from '../authentication/authentication.module';
import { DigitalCompetencySuggestionsModule } from '../digital-competency-suggestions/digital-competency-suggestions.module';
import { EducationPlanDigitalCompetencyService } from '../digital-competency-suggestions/application/education-plan-digital-competency.service';
import { EducationPlanPedagogicalSuggestionOrchestrationService } from './application/education-plan-pedagogical-suggestion-orchestration.service';
import type { SchoolUnitPedagogicalSuggestionGeneratorResolver } from './application/school-unit-pedagogical-suggestion-generator-resolver-port';
import { EnvironmentSchoolUnitPedagogicalSuggestionGeneratorResolver } from './infrastructure/environment-school-unit-pedagogical-suggestion-generator-resolver';
import { EducationPlanPedagogicalSuggestionController } from './presentation/education-plan-pedagogical-suggestion.controller';

export const schoolUnitPedagogicalSuggestionGeneratorResolverToken = Symbol(
  'SchoolUnitPedagogicalSuggestionGeneratorResolver',
);

import { DatabaseModule } from '../infrastructure/database/database.module';
import { EducationPlanPedagogicalReviewService } from './application/education-plan-pedagogical-review.service';
import { DrizzlePedagogicalReviewRepository } from './infrastructure/drizzle-pedagogical-review.repository';
import { EducationPlanPedagogicalReviewController } from './presentation/education-plan-pedagogical-review.controller';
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

      useFactory: (): SchoolUnitPedagogicalSuggestionGeneratorResolver => {
        const nodeEnvironment = process.env['NODE_ENV'];

        return new EnvironmentSchoolUnitPedagogicalSuggestionGeneratorResolver({
          /*
           * A deployment-wide Gemini key is strictly a Development/Test fallback.
           * Production will later resolve provider configuration by SchoolUnit.
           */
          allowEnvironmentFallback: nodeEnvironment !== 'production',

          apiKey: process.env['GEMINI_API_KEY'],

          /*
           * API bootstrap already validates the canonical environment contract.
           * The literal below mirrors the canonical configuration default for
           * test/module contexts that do not execute main.ts.
           */
          model: process.env['GEMINI_MODEL'] ?? 'gemini-3.6-flash',
        });
      },
    },

    {
      provide: EducationPlanPedagogicalSuggestionOrchestrationService,

      inject: [
        EducationPlanDigitalCompetencyService,
        schoolUnitPedagogicalSuggestionGeneratorResolverToken,
      ],

      useFactory: (
        digitalCompetencyService: EducationPlanDigitalCompetencyService,
        resolver: SchoolUnitPedagogicalSuggestionGeneratorResolver,
      ) =>
        new EducationPlanPedagogicalSuggestionOrchestrationService(
          digitalCompetencyService,
          resolver,
        ),
    },
  ],
})
export class PedagogicalSuggestionsModule {}
