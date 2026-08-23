import type {
  SchoolAiConfigurationProvider,
  SchoolAiConfigurationStatus,
} from '@teaching-plan-ai/contracts';
import type { EncryptedSecretV1 } from '@teaching-plan-ai/security';

export interface SchoolAiConfigurationRecord {
  readonly provider: SchoolAiConfigurationProvider;
  readonly model: string;
  readonly status: SchoolAiConfigurationStatus;
  readonly encryptedCredential: EncryptedSecretV1;
  readonly revision: number;
  readonly updatedAt: Date;
}

export interface ReadSchoolAiConfigurationInput {
  readonly schoolUnitId: string;
  readonly provider: SchoolAiConfigurationProvider;
}

export interface UpsertSchoolAiConfigurationInput {
  readonly schoolUnitId: string;
  readonly provider: SchoolAiConfigurationProvider;
  readonly model: string;
  readonly status: SchoolAiConfigurationStatus;
  readonly encryptedCredential: EncryptedSecretV1;
  readonly expectedRevision: number | null;
}

export type UpsertSchoolAiConfigurationResult =
  | {
      readonly kind: 'CREATED';
      readonly value: SchoolAiConfigurationRecord;
    }
  | {
      readonly kind: 'UPDATED';
      readonly value: SchoolAiConfigurationRecord;
    }
  | {
      readonly kind: 'STALE';
    };

export interface SchoolAiConfigurationRepository {
  read(
    input: ReadSchoolAiConfigurationInput,
  ): Promise<SchoolAiConfigurationRecord | null>;

  upsert(
    input: UpsertSchoolAiConfigurationInput,
  ): Promise<UpsertSchoolAiConfigurationResult>;
}