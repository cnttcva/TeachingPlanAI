import type { EncryptedSecretV1 } from '@teaching-plan-ai/security';
import { and, eq, sql } from 'drizzle-orm';

import type { Database } from '../../client.js';
import {
  schoolUnitAiProviderConfigurations,
  type SchoolUnitAiProviderCode,
  type SchoolUnitAiProviderConfiguration,
  type SchoolUnitAiProviderStatus,
} from '../../schema/ai-orchestration/school-unit-ai-provider-configuration.js';

export interface ReadSchoolUnitAiProviderConfigurationInput {
  readonly schoolUnitId: string;
  readonly provider: SchoolUnitAiProviderCode;
}

export interface UpsertSchoolUnitAiProviderConfigurationInput {
  readonly schoolUnitId: string;
  readonly provider: SchoolUnitAiProviderCode;
  readonly model: string;
  readonly status: SchoolUnitAiProviderStatus;
  readonly encryptedCredential: EncryptedSecretV1;
  readonly expectedRevision: number | null;
  readonly updatedAt?: Date;
}

export type UpsertSchoolUnitAiProviderConfigurationResult =
  | {
      readonly kind: 'CREATED';
      readonly value: SchoolUnitAiProviderConfiguration;
    }
  | {
      readonly kind: 'UPDATED';
      readonly value: SchoolUnitAiProviderConfiguration;
    }
  | {
      readonly kind: 'STALE';
    };

function isUniqueViolation(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error as { readonly code?: unknown }).code === '23505'
  );
}

export async function readSchoolUnitAiProviderConfiguration(
  database: Database,
  input: ReadSchoolUnitAiProviderConfigurationInput,
): Promise<SchoolUnitAiProviderConfiguration | null> {
  const rows = await database
    .select()
    .from(schoolUnitAiProviderConfigurations)
    .where(
      and(
        eq(
          schoolUnitAiProviderConfigurations.schoolUnitId,
          input.schoolUnitId,
        ),
        eq(
          schoolUnitAiProviderConfigurations.provider,
          input.provider,
        ),
      ),
    )
    .limit(2);

  if (rows.length > 1) {
    throw new Error(
      'More than one SchoolUnit AI provider configuration exists for the same provider.',
    );
  }

  return rows[0] ?? null;
}

export async function readActiveSchoolUnitAiProviderConfiguration(
  database: Database,
  input: ReadSchoolUnitAiProviderConfigurationInput,
): Promise<SchoolUnitAiProviderConfiguration | null> {
  const configuration =
    await readSchoolUnitAiProviderConfiguration(
      database,
      input,
    );

  return configuration?.status === 'ACTIVE'
    ? configuration
    : null;
}

export async function upsertSchoolUnitAiProviderConfiguration(
  database: Database,
  input: UpsertSchoolUnitAiProviderConfigurationInput,
): Promise<UpsertSchoolUnitAiProviderConfigurationResult> {
  const existingRows = await database
    .select({
      id: schoolUnitAiProviderConfigurations.id,
      revision: schoolUnitAiProviderConfigurations.revision,
    })
    .from(schoolUnitAiProviderConfigurations)
    .where(
      and(
        eq(
          schoolUnitAiProviderConfigurations.schoolUnitId,
          input.schoolUnitId,
        ),
        eq(
          schoolUnitAiProviderConfigurations.provider,
          input.provider,
        ),
      ),
    )
    .limit(2);

  if (existingRows.length > 1) {
    throw new Error(
      'More than one SchoolUnit AI provider configuration exists for the same provider.',
    );
  }

  const existing = existingRows[0];
  const changedAt = input.updatedAt ?? new Date();

  if (existing === undefined) {
    if (input.expectedRevision !== null) {
      return {
        kind: 'STALE',
      };
    }

    try {
      const [created] = await database
        .insert(schoolUnitAiProviderConfigurations)
        .values({
          schoolUnitId: input.schoolUnitId,
          provider: input.provider,
          model: input.model,
          status: input.status,
          credentialAlgorithm:
            input.encryptedCredential.algorithm,
          credentialVersion:
            input.encryptedCredential.version,
          credentialCiphertext:
            input.encryptedCredential.ciphertext,
          credentialIv:
            input.encryptedCredential.iv,
          credentialAuthTag:
            input.encryptedCredential.authTag,
          revision: 1,
          createdAt: changedAt,
          updatedAt: changedAt,
        })
        .returning();

      if (created === undefined) {
        throw new Error(
          'SchoolUnit AI provider configuration insert returned no row.',
        );
      }

      return {
        kind: 'CREATED',
        value: created,
      };
    } catch (error) {
      if (isUniqueViolation(error)) {
        return {
          kind: 'STALE',
        };
      }

      throw error;
    }
  }

  if (
    input.expectedRevision === null ||
    existing.revision !== input.expectedRevision
  ) {
    return {
      kind: 'STALE',
    };
  }

  const [updated] = await database
    .update(schoolUnitAiProviderConfigurations)
    .set({
      model: input.model,
      status: input.status,
      credentialAlgorithm:
        input.encryptedCredential.algorithm,
      credentialVersion:
        input.encryptedCredential.version,
      credentialCiphertext:
        input.encryptedCredential.ciphertext,
      credentialIv:
        input.encryptedCredential.iv,
      credentialAuthTag:
        input.encryptedCredential.authTag,
      revision:
        sql`${schoolUnitAiProviderConfigurations.revision} + 1`,
      updatedAt: changedAt,
    })
    .where(
      and(
        eq(
          schoolUnitAiProviderConfigurations.id,
          existing.id,
        ),
        eq(
          schoolUnitAiProviderConfigurations.schoolUnitId,
          input.schoolUnitId,
        ),
        eq(
          schoolUnitAiProviderConfigurations.provider,
          input.provider,
        ),
        eq(
          schoolUnitAiProviderConfigurations.revision,
          input.expectedRevision,
        ),
      ),
    )
    .returning();

  if (updated === undefined) {
    return {
      kind: 'STALE',
    };
  }

  return {
    kind: 'UPDATED',
    value: updated,
  };
}