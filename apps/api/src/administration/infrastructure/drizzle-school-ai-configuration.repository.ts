import {
  readSchoolUnitAiProviderConfiguration,
  upsertSchoolUnitAiProviderConfiguration,
  type SchoolUnitAiProviderConfiguration,
} from '@teaching-plan-ai/database';
import { Injectable } from '@nestjs/common';

import type {
  ReadSchoolAiConfigurationInput,
  SchoolAiConfigurationRecord,
  SchoolAiConfigurationRepository,
  UpsertSchoolAiConfigurationInput,
  UpsertSchoolAiConfigurationResult,
} from '../application/school-ai-configuration.repository-port';
// eslint-disable-next-line @typescript-eslint/consistent-type-imports -- NestJS dependency injection requires the runtime class.
import { DatabaseService } from '../../infrastructure/database/database.service';

function toRecord(
  row: SchoolUnitAiProviderConfiguration,
): SchoolAiConfigurationRecord {
  if (
    row.credentialAlgorithm !== 'AES-256-GCM' ||
    row.credentialVersion !== 1
  ) {
    throw new Error(
      'Unsupported SchoolUnit AI credential encryption format.',
    );
  }

  return {
    provider: row.provider,
    model: row.model,
    status: row.status,
    encryptedCredential: {
      algorithm: 'AES-256-GCM',
      version: 1,
      ciphertext: row.credentialCiphertext,
      iv: row.credentialIv,
      authTag: row.credentialAuthTag,
    },
    revision: row.revision,
    updatedAt: row.updatedAt,
  };
}

@Injectable()
export class DrizzleSchoolAiConfigurationRepository
  implements SchoolAiConfigurationRepository
{
  constructor(
    private readonly databaseService: DatabaseService,
  ) {}

  async read(
    input: ReadSchoolAiConfigurationInput,
  ): Promise<SchoolAiConfigurationRecord | null> {
    const row =
      await readSchoolUnitAiProviderConfiguration(
        this.databaseService.database,
        input,
      );

    return row === null
      ? null
      : toRecord(row);
  }

  async upsert(
    input: UpsertSchoolAiConfigurationInput,
  ): Promise<UpsertSchoolAiConfigurationResult> {
    const result =
      await upsertSchoolUnitAiProviderConfiguration(
        this.databaseService.database,
        input,
      );

    if (result.kind === 'STALE') {
      return {
        kind: 'STALE',
      };
    }

    return {
      kind: result.kind,
      value: toRecord(result.value),
    };
  }
}