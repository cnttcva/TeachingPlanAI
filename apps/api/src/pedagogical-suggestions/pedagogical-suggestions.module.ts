import { Module } from '@nestjs/common';

import type { SchoolUnitPedagogicalSuggestionGeneratorResolver } from './application/school-unit-pedagogical-suggestion-generator-resolver-port';
import { EnvironmentSchoolUnitPedagogicalSuggestionGeneratorResolver } from './infrastructure/environment-school-unit-pedagogical-suggestion-generator-resolver';

export const schoolUnitPedagogicalSuggestionGeneratorResolverToken = Symbol(
  'SchoolUnitPedagogicalSuggestionGeneratorResolver',
);

@Module({
  providers: [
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
  ],

  exports: [schoolUnitPedagogicalSuggestionGeneratorResolverToken],
})
export class PedagogicalSuggestionsModule {}
