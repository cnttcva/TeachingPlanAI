import type { PedagogicalSuggestionGenerator } from '../application/pedagogical-suggestion-generator-port';
import type { SchoolUnitPedagogicalSuggestionGeneratorResolver } from '../application/school-unit-pedagogical-suggestion-generator-resolver-port';
import {
  createGeminiPedagogicalSuggestionGenerator,
  type GeminiPedagogicalSuggestionGeneratorOptions,
} from './gemini-pedagogical-suggestion-generator';

export type GeminiPedagogicalSuggestionGeneratorFactory = (
  options: GeminiPedagogicalSuggestionGeneratorOptions,
) => PedagogicalSuggestionGenerator;

export interface EnvironmentSchoolUnitPedagogicalSuggestionGeneratorResolverOptions {
  /**
   * Environment-wide credential fallback is intentionally limited to
   * Development/Test. Production must eventually resolve configuration
   * belonging to the authenticated SchoolUnit.
   */
  readonly allowEnvironmentFallback: boolean;

  readonly apiKey: string | undefined;

  readonly model: string;

  readonly createGenerator?: GeminiPedagogicalSuggestionGeneratorFactory;
}

export class SchoolUnitPedagogicalSuggestionProviderContextInvalidError extends Error {
  constructor() {
    super('SchoolUnit AI provider context is invalid.');

    this.name = 'SchoolUnitPedagogicalSuggestionProviderContextInvalidError';
  }
}

export class EnvironmentSchoolUnitPedagogicalSuggestionGeneratorResolver implements SchoolUnitPedagogicalSuggestionGeneratorResolver {
  private readonly allowEnvironmentFallback: boolean;

  private readonly apiKey: string | undefined;

  private readonly model: string;

  private readonly createGenerator: GeminiPedagogicalSuggestionGeneratorFactory;

  constructor(options: EnvironmentSchoolUnitPedagogicalSuggestionGeneratorResolverOptions) {
    this.allowEnvironmentFallback = options.allowEnvironmentFallback;
    this.apiKey = options.apiKey;

    const normalizedModel = options.model.trim();

    if (normalizedModel.length === 0) {
      throw new Error('Gemini model must not be blank.');
    }

    this.model = normalizedModel;

    this.createGenerator = options.createGenerator ?? createGeminiPedagogicalSuggestionGenerator;
  }

  async resolve(schoolUnitId: string): Promise<PedagogicalSuggestionGenerator | null> {
    if (schoolUnitId.trim().length === 0) {
      throw new SchoolUnitPedagogicalSuggestionProviderContextInvalidError();
    }

    if (!this.allowEnvironmentFallback) {
      return null;
    }

    if (typeof this.apiKey !== 'string') {
      return null;
    }

    const normalizedApiKey = this.apiKey.trim();

    if (normalizedApiKey.length === 0) {
      return null;
    }

    return this.createGenerator({
      apiKey: normalizedApiKey,
      model: this.model,
    });
  }
}
