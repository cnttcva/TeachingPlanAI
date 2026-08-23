import {
  readSchoolUnitAiProviderConfiguration,
  type Database,
  type SchoolUnitAiProviderConfiguration,
} from '@teaching-plan-ai/database';
import { decryptSecretWithAes256Gcm, type EncryptedSecretV1 } from '@teaching-plan-ai/security';

import type { PedagogicalSuggestionGenerator } from '../application/pedagogical-suggestion-generator-port';
import type { SchoolUnitPedagogicalSuggestionGeneratorResolver } from '../application/school-unit-pedagogical-suggestion-generator-resolver-port';
import {
  type GeminiPedagogicalSuggestionGeneratorFactory,
  SchoolUnitPedagogicalSuggestionProviderContextInvalidError,
} from './environment-school-unit-pedagogical-suggestion-generator-resolver';
import { createGeminiPedagogicalSuggestionGenerator } from './gemini-pedagogical-suggestion-generator';

type SchoolUnitAiProviderConfigurationForResolver = Pick<
  SchoolUnitAiProviderConfiguration,
  | 'schoolUnitId'
  | 'provider'
  | 'model'
  | 'status'
  | 'credentialAlgorithm'
  | 'credentialVersion'
  | 'credentialCiphertext'
  | 'credentialIv'
  | 'credentialAuthTag'
>;

export type SchoolUnitAiProviderConfigurationReader = (
  database: Database,
  input: {
    readonly schoolUnitId: string;
    readonly provider: 'GEMINI';
  },
) => Promise<SchoolUnitAiProviderConfigurationForResolver | null>;

export interface DatabaseSchoolUnitPedagogicalSuggestionGeneratorResolverOptions {
  readonly database: Database;

  readonly credentialEncryptionKeyHex: string | undefined;

  readonly fallbackResolver: SchoolUnitPedagogicalSuggestionGeneratorResolver;

  readonly readConfiguration?: SchoolUnitAiProviderConfigurationReader;

  readonly createGenerator?: GeminiPedagogicalSuggestionGeneratorFactory;
}

export class SchoolUnitPedagogicalSuggestionConfigurationInvalidError extends Error {
  constructor() {
    super('SchoolUnit AI provider configuration could not be authenticated.');

    this.name = 'SchoolUnitPedagogicalSuggestionConfigurationInvalidError';
  }
}

function buildCredentialAssociatedData(schoolUnitId: string): string {
  return `school-unit:${schoolUnitId}:provider:GEMINI:v1`;
}

function toEncryptedSecret(
  configuration: SchoolUnitAiProviderConfigurationForResolver,
): EncryptedSecretV1 {
  if (
    configuration.credentialAlgorithm !== 'AES-256-GCM' ||
    configuration.credentialVersion !== 1
  ) {
    throw new SchoolUnitPedagogicalSuggestionConfigurationInvalidError();
  }

  return {
    algorithm: 'AES-256-GCM',
    version: 1,
    ciphertext: configuration.credentialCiphertext,
    iv: configuration.credentialIv,
    authTag: configuration.credentialAuthTag,
  };
}

export class DatabaseSchoolUnitPedagogicalSuggestionGeneratorResolver implements SchoolUnitPedagogicalSuggestionGeneratorResolver {
  private readonly database: Database;

  private readonly credentialEncryptionKeyHex: string | undefined;

  private readonly fallbackResolver: SchoolUnitPedagogicalSuggestionGeneratorResolver;

  private readonly readConfiguration: SchoolUnitAiProviderConfigurationReader;

  private readonly createGenerator: GeminiPedagogicalSuggestionGeneratorFactory;

  constructor(options: DatabaseSchoolUnitPedagogicalSuggestionGeneratorResolverOptions) {
    this.database = options.database;
    this.credentialEncryptionKeyHex = options.credentialEncryptionKeyHex;
    this.fallbackResolver = options.fallbackResolver;

    this.readConfiguration = options.readConfiguration ?? readSchoolUnitAiProviderConfiguration;

    this.createGenerator = options.createGenerator ?? createGeminiPedagogicalSuggestionGenerator;
  }

  async resolve(schoolUnitId: string): Promise<PedagogicalSuggestionGenerator | null> {
    const normalizedSchoolUnitId = schoolUnitId.trim();

    if (normalizedSchoolUnitId.length === 0) {
      throw new SchoolUnitPedagogicalSuggestionProviderContextInvalidError();
    }

    const configuration = await this.readConfiguration(this.database, {
      schoolUnitId: normalizedSchoolUnitId,
      provider: 'GEMINI',
    });

    /*
     * Environment fallback is allowed only when this SchoolUnit has
     * never configured a provider. An explicit tenant configuration
     * must never silently fall back to a deployment-wide credential.
     */
    if (configuration === null) {
      return this.fallbackResolver.resolve(normalizedSchoolUnitId);
    }

    /*
     * Defense in depth: even if a repository implementation is faulty,
     * never accept a configuration belonging to another SchoolUnit.
     */
    if (
      configuration.schoolUnitId !== normalizedSchoolUnitId ||
      configuration.provider !== 'GEMINI'
    ) {
      throw new SchoolUnitPedagogicalSuggestionConfigurationInvalidError();
    }

    if (configuration.status !== 'ACTIVE') {
      return null;
    }

    if (
      typeof this.credentialEncryptionKeyHex !== 'string' ||
      this.credentialEncryptionKeyHex.trim().length === 0
    ) {
      return null;
    }

    let apiKey: string;

    try {
      apiKey = decryptSecretWithAes256Gcm({
        encrypted: toEncryptedSecret(configuration),
        keyHex: this.credentialEncryptionKeyHex,
        associatedData: buildCredentialAssociatedData(normalizedSchoolUnitId),
      });
    } catch {
      throw new SchoolUnitPedagogicalSuggestionConfigurationInvalidError();
    }

    return this.createGenerator({
      apiKey,
      model: configuration.model,
    });
  }
}
