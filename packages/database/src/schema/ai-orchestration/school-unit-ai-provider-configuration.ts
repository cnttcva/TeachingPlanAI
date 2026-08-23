import { sql } from 'drizzle-orm';
import {
  check,
  index,
  integer,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

import { schoolUnits } from '../organization/school-unit.js';
import { aiOrchestrationSchema } from './schema.js';

export const schoolUnitAiProviderCodes = ['GEMINI'] as const;

export type SchoolUnitAiProviderCode =
  (typeof schoolUnitAiProviderCodes)[number];

export const schoolUnitAiProviderStatuses = [
  'ACTIVE',
  'DISABLED',
] as const;

export type SchoolUnitAiProviderStatus =
  (typeof schoolUnitAiProviderStatuses)[number];

export const schoolUnitAiProviderConfigurations =
  aiOrchestrationSchema.table(
    'school_unit_ai_provider_configs',
    {
      id: uuid('id').defaultRandom().primaryKey(),

      schoolUnitId: uuid('school_unit_id')
        .notNull()
        .references(() => schoolUnits.id, {
          onDelete: 'restrict',
        }),

      provider: varchar('provider', {
        length: 32,
        enum: schoolUnitAiProviderCodes,
      }).notNull(),

      model: varchar('model', {
        length: 128,
      }).notNull(),

      status: varchar('status', {
        length: 16,
        enum: schoolUnitAiProviderStatuses,
      })
        .default('ACTIVE')
        .notNull(),

      credentialAlgorithm: varchar('credential_algorithm', {
        length: 32,
      })
        .default('AES-256-GCM')
        .notNull(),

      credentialVersion: integer('credential_version')
        .default(1)
        .notNull(),

      credentialCiphertext: text('credential_ciphertext').notNull(),

      credentialIv: varchar('credential_iv', {
        length: 64,
      }).notNull(),

      credentialAuthTag: varchar('credential_auth_tag', {
        length: 64,
      }).notNull(),

      revision: integer('revision')
        .default(1)
        .notNull(),

      createdAt: timestamp('created_at', {
        withTimezone: true,
        mode: 'date',
        precision: 3,
      })
        .defaultNow()
        .notNull(),

      updatedAt: timestamp('updated_at', {
        withTimezone: true,
        mode: 'date',
        precision: 3,
      })
        .defaultNow()
        .notNull(),
    },
    (table) => [
      uniqueIndex(
        'school_unit_ai_provider_configs_school_provider_uq',
      ).on(
        table.schoolUnitId,
        table.provider,
      ),

      index(
        'school_unit_ai_provider_configs_school_status_idx',
      ).on(
        table.schoolUnitId,
        table.status,
      ),

      check(
        'school_unit_ai_provider_configs_provider_valid',
        sql`${table.provider} = 'GEMINI'`,
      ),

      check(
        'school_unit_ai_provider_configs_model_not_blank',
        sql`length(trim(${table.model})) > 0`,
      ),

      check(
        'school_unit_ai_provider_configs_status_valid',
        sql`${table.status} in ('ACTIVE', 'DISABLED')`,
      ),

      check(
        'school_unit_ai_provider_configs_algorithm_valid',
        sql`${table.credentialAlgorithm} = 'AES-256-GCM'`,
      ),

      check(
        'school_unit_ai_provider_configs_credential_version_valid',
        sql`${table.credentialVersion} = 1`,
      ),

      check(
        'school_unit_ai_provider_configs_ciphertext_valid',
        sql`${table.credentialCiphertext} ~ '^[A-Za-z0-9_-]+$'`,
      ),

      check(
        'school_unit_ai_provider_configs_iv_valid',
        sql`${table.credentialIv} ~ '^[A-Za-z0-9_-]{16}$'`,
      ),

      check(
        'school_unit_ai_provider_configs_auth_tag_valid',
        sql`${table.credentialAuthTag} ~ '^[A-Za-z0-9_-]{22}$'`,
      ),

      check(
        'school_unit_ai_provider_configs_revision_positive',
        sql`${table.revision} >= 1`,
      ),
    ],
  );

export type SchoolUnitAiProviderConfiguration =
  typeof schoolUnitAiProviderConfigurations.$inferSelect;

export type NewSchoolUnitAiProviderConfiguration =
  typeof schoolUnitAiProviderConfigurations.$inferInsert;