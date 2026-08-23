import type { Database } from '@teaching-plan-ai/database';
import { encryptSecretWithAes256Gcm } from '@teaching-plan-ai/security';

import type { PedagogicalSuggestionGenerator } from '../application/pedagogical-suggestion-generator-port';
import type { SchoolUnitPedagogicalSuggestionGeneratorResolver } from '../application/school-unit-pedagogical-suggestion-generator-resolver-port';
import {
  DatabaseSchoolUnitPedagogicalSuggestionGeneratorResolver,
  SchoolUnitPedagogicalSuggestionConfigurationInvalidError,
  type SchoolUnitAiProviderConfigurationReader,
} from './database-school-unit-pedagogical-suggestion-generator-resolver';
import type { GeminiPedagogicalSuggestionGeneratorFactory } from './environment-school-unit-pedagogical-suggestion-generator-resolver';
import { SchoolUnitPedagogicalSuggestionProviderContextInvalidError } from './environment-school-unit-pedagogical-suggestion-generator-resolver';

const schoolUnitA = '10000000-0000-4000-8000-000000000001';

const schoolUnitB = '20000000-0000-4000-8000-000000000001';

const encryptionKey = '11'.repeat(32);

const database = {} as Database;

const fakeGenerator: PedagogicalSuggestionGenerator = {
  async generate(): Promise<unknown> {
    return {};
  },
};

function associatedData(schoolUnitId: string): string {
  return `school-unit:${schoolUnitId}:provider:GEMINI:v1`;
}

function createConfiguration(
  input: {
    readonly schoolUnitId?: string;
    readonly status?: 'ACTIVE' | 'DISABLED';
    readonly apiKey?: string;
  } = {},
) {
  const schoolUnitId = input.schoolUnitId ?? schoolUnitA;

  const encrypted = encryptSecretWithAes256Gcm({
    plaintext: input.apiKey ?? 'tenant-gemini-key',
    keyHex: encryptionKey,
    associatedData: associatedData(schoolUnitId),
  });

  return {
    schoolUnitId,
    provider: 'GEMINI' as const,
    model: 'gemini-3.6-flash',
    status: input.status ?? 'ACTIVE',
    credentialAlgorithm: encrypted.algorithm,
    credentialVersion: encrypted.version,
    credentialCiphertext: encrypted.ciphertext,
    credentialIv: encrypted.iv,
    credentialAuthTag: encrypted.authTag,
  };
}

function createHarness(key: string | undefined) {
  const readConfiguration = jest.fn<
    ReturnType<SchoolUnitAiProviderConfigurationReader>,
    Parameters<SchoolUnitAiProviderConfigurationReader>
  >();

  const fallbackResolve = jest.fn<Promise<PedagogicalSuggestionGenerator | null>, [string]>();

  const fallbackResolver: SchoolUnitPedagogicalSuggestionGeneratorResolver = {
    resolve: fallbackResolve,
  };

  const createGenerator = jest.fn<
    ReturnType<GeminiPedagogicalSuggestionGeneratorFactory>,
    Parameters<GeminiPedagogicalSuggestionGeneratorFactory>
  >(() => fakeGenerator);

  const resolver = new DatabaseSchoolUnitPedagogicalSuggestionGeneratorResolver({
    database,
    credentialEncryptionKeyHex: key,
    fallbackResolver,
    readConfiguration,
    createGenerator,
  });

  return {
    resolver,
    readConfiguration,
    fallbackResolve,
    createGenerator,
  };
}

describe('DatabaseSchoolUnitPedagogicalSuggestionGeneratorResolver', () => {
  it('reads only the requested SchoolUnit configuration and creates Gemini with the decrypted tenant credential', async () => {
    const harness = createHarness(encryptionKey);

    harness.readConfiguration.mockResolvedValue(createConfiguration());

    await expect(harness.resolver.resolve(schoolUnitA)).resolves.toBe(fakeGenerator);

    expect(harness.readConfiguration).toHaveBeenCalledWith(database, {
      schoolUnitId: schoolUnitA,
      provider: 'GEMINI',
    });

    expect(harness.createGenerator).toHaveBeenCalledWith({
      apiKey: 'tenant-gemini-key',
      model: 'gemini-3.6-flash',
    });

    expect(harness.fallbackResolve).not.toHaveBeenCalled();
  });

  it('uses development/test fallback only when the SchoolUnit has no provider configuration', async () => {
    const harness = createHarness(encryptionKey);

    harness.readConfiguration.mockResolvedValue(null);

    harness.fallbackResolve.mockResolvedValue(fakeGenerator);

    await expect(harness.resolver.resolve(schoolUnitA)).resolves.toBe(fakeGenerator);

    expect(harness.fallbackResolve).toHaveBeenCalledWith(schoolUnitA);

    expect(harness.createGenerator).not.toHaveBeenCalled();
  });

  it('does not fall back when the SchoolUnit explicitly disabled its provider', async () => {
    const harness = createHarness(encryptionKey);

    harness.readConfiguration.mockResolvedValue(
      createConfiguration({
        status: 'DISABLED',
      }),
    );

    await expect(harness.resolver.resolve(schoolUnitA)).resolves.toBeNull();

    expect(harness.fallbackResolve).not.toHaveBeenCalled();

    expect(harness.createGenerator).not.toHaveBeenCalled();
  });

  it('fails closed when an active tenant configuration exists but the deployment master key is unavailable', async () => {
    const harness = createHarness(undefined);

    harness.readConfiguration.mockResolvedValue(createConfiguration());

    await expect(harness.resolver.resolve(schoolUnitA)).resolves.toBeNull();

    expect(harness.fallbackResolve).not.toHaveBeenCalled();

    expect(harness.createGenerator).not.toHaveBeenCalled();
  });

  it('rejects a repository result belonging to another SchoolUnit instead of using a cross-tenant credential', async () => {
    const harness = createHarness(encryptionKey);

    harness.readConfiguration.mockResolvedValue(
      createConfiguration({
        schoolUnitId: schoolUnitB,
      }),
    );

    await expect(harness.resolver.resolve(schoolUnitA)).rejects.toBeInstanceOf(
      SchoolUnitPedagogicalSuggestionConfigurationInvalidError,
    );

    expect(harness.fallbackResolve).not.toHaveBeenCalled();

    expect(harness.createGenerator).not.toHaveBeenCalled();
  });

  it('rejects a credential that cannot be authenticated with the requested SchoolUnit AAD', async () => {
    const harness = createHarness(encryptionKey);

    const configuration = createConfiguration({
      schoolUnitId: schoolUnitA,
    });

    const encryptedForOtherTenant = encryptSecretWithAes256Gcm({
      plaintext: 'wrong-tenant-key',
      keyHex: encryptionKey,
      associatedData: associatedData(schoolUnitB),
    });

    harness.readConfiguration.mockResolvedValue({
      ...configuration,
      credentialCiphertext: encryptedForOtherTenant.ciphertext,
      credentialIv: encryptedForOtherTenant.iv,
      credentialAuthTag: encryptedForOtherTenant.authTag,
    });

    await expect(harness.resolver.resolve(schoolUnitA)).rejects.toBeInstanceOf(
      SchoolUnitPedagogicalSuggestionConfigurationInvalidError,
    );

    expect(harness.fallbackResolve).not.toHaveBeenCalled();

    expect(harness.createGenerator).not.toHaveBeenCalled();
  });

  it('rejects a blank SchoolUnit before reading configuration or invoking fallback', async () => {
    const harness = createHarness(encryptionKey);

    await expect(harness.resolver.resolve('   ')).rejects.toBeInstanceOf(
      SchoolUnitPedagogicalSuggestionProviderContextInvalidError,
    );

    expect(harness.readConfiguration).not.toHaveBeenCalled();

    expect(harness.fallbackResolve).not.toHaveBeenCalled();

    expect(harness.createGenerator).not.toHaveBeenCalled();
  });
});
