import type { PedagogicalSuggestionGenerator } from '../application/pedagogical-suggestion-generator-port';
import {
  EnvironmentSchoolUnitPedagogicalSuggestionGeneratorResolver,
  type GeminiPedagogicalSuggestionGeneratorFactory,
  SchoolUnitPedagogicalSuggestionProviderContextInvalidError,
} from './environment-school-unit-pedagogical-suggestion-generator-resolver';

const schoolUnitId = '4cca59fe-47d3-4190-ad67-66a2de7df618';

const fakeGenerator: PedagogicalSuggestionGenerator = {
  async generate(): Promise<unknown> {
    return {};
  },
};

describe('EnvironmentSchoolUnitPedagogicalSuggestionGeneratorResolver', () => {
  it('returns null when no development Gemini credential is configured', async () => {
    const createGenerator = jest.fn<
      ReturnType<GeminiPedagogicalSuggestionGeneratorFactory>,
      Parameters<GeminiPedagogicalSuggestionGeneratorFactory>
    >(() => fakeGenerator);

    const resolver = new EnvironmentSchoolUnitPedagogicalSuggestionGeneratorResolver({
      allowEnvironmentFallback: true,
      apiKey: undefined,
      model: 'gemini-3.6-flash',
      createGenerator,
    });

    await expect(resolver.resolve(schoolUnitId)).resolves.toBeNull();

    expect(createGenerator).not.toHaveBeenCalled();
  });

  it('does not use the deployment-wide Gemini credential when environment fallback is disabled', async () => {
    const createGenerator = jest.fn<
      ReturnType<GeminiPedagogicalSuggestionGeneratorFactory>,
      Parameters<GeminiPedagogicalSuggestionGeneratorFactory>
    >(() => fakeGenerator);

    const resolver = new EnvironmentSchoolUnitPedagogicalSuggestionGeneratorResolver({
      allowEnvironmentFallback: false,
      apiKey: 'development-only-key',
      model: 'gemini-3.6-flash',
      createGenerator,
    });

    await expect(resolver.resolve(schoolUnitId)).resolves.toBeNull();

    expect(createGenerator).not.toHaveBeenCalled();
  });

  it('creates a Gemini generator only when development environment fallback is enabled and configured', async () => {
    const createGenerator = jest.fn<
      ReturnType<GeminiPedagogicalSuggestionGeneratorFactory>,
      Parameters<GeminiPedagogicalSuggestionGeneratorFactory>
    >(() => fakeGenerator);

    const resolver = new EnvironmentSchoolUnitPedagogicalSuggestionGeneratorResolver({
      allowEnvironmentFallback: true,
      apiKey: 'development-only-key',
      model: 'gemini-3.6-flash',
      createGenerator,
    });

    await expect(resolver.resolve(schoolUnitId)).resolves.toBe(fakeGenerator);

    expect(createGenerator).toHaveBeenCalledTimes(1);

    expect(createGenerator).toHaveBeenCalledWith({
      apiKey: 'development-only-key',
      model: 'gemini-3.6-flash',
    });
  });

  it('rejects a blank SchoolUnit context before resolving any provider', async () => {
    const createGenerator = jest.fn<
      ReturnType<GeminiPedagogicalSuggestionGeneratorFactory>,
      Parameters<GeminiPedagogicalSuggestionGeneratorFactory>
    >(() => fakeGenerator);

    const resolver = new EnvironmentSchoolUnitPedagogicalSuggestionGeneratorResolver({
      allowEnvironmentFallback: true,
      apiKey: 'development-only-key',
      model: 'gemini-3.6-flash',
      createGenerator,
    });

    await expect(resolver.resolve('   ')).rejects.toBeInstanceOf(
      SchoolUnitPedagogicalSuggestionProviderContextInvalidError,
    );

    expect(createGenerator).not.toHaveBeenCalled();
  });
});
