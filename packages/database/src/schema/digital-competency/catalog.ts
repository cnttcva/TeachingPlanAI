import { sql } from 'drizzle-orm';
import {
  check,
  index,
  integer,
  jsonb,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

import { digitalCompetencySchema } from './schema.js';

export const digitalCompetencyFrameworkVersionStatuses = ['DRAFT', 'ACTIVE', 'RETIRED'] as const;

export type DigitalCompetencyFrameworkVersionStatus =
  (typeof digitalCompetencyFrameworkVersionStatuses)[number];

export interface DigitalCompetencyComponentMappingMetadata {
  readonly triggerKeywords: readonly string[];
  readonly triggerKeywordsAscii: readonly string[];
  readonly requiredConditions: readonly string[];
  readonly exclusionCases: readonly string[];
  readonly suggestedEvidence: readonly string[];
  readonly prioritySubjects: readonly string[];
  readonly representativeExample: string;
  readonly sourceReference: string;
}

export const digitalCompetencyFrameworks = digitalCompetencySchema.table(
  'frameworks',
  {
    id: uuid('id').defaultRandom().primaryKey(),

    code: varchar('code', {
      length: 64,
    }).notNull(),

    name: varchar('name', {
      length: 240,
    }).notNull(),

    revision: integer('revision').default(1).notNull(),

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
    uniqueIndex('digital_competency_frameworks_code_uq').on(table.code),

    check('digital_competency_frameworks_code_not_blank', sql`length(trim(${table.code})) > 0`),

    check('digital_competency_frameworks_name_not_blank', sql`length(trim(${table.name})) > 0`),

    check('digital_competency_frameworks_revision_positive', sql`${table.revision} >= 1`),
  ],
);

export const digitalCompetencyFrameworkVersions = digitalCompetencySchema.table(
  'framework_versions',
  {
    id: uuid('id').defaultRandom().primaryKey(),

    frameworkId: uuid('framework_id')
      .notNull()
      .references(() => digitalCompetencyFrameworks.id, {
        onDelete: 'restrict',
      }),

    version: varchar('version', {
      length: 64,
    }).notNull(),

    status: varchar('status', {
      length: 16,
      enum: digitalCompetencyFrameworkVersionStatuses,
    })
      .default('DRAFT')
      .notNull(),

    expectedComponentCount: integer('expected_component_count').default(24).notNull(),

    expectedIndicatorCount: integer('expected_indicator_count').default(109).notNull(),

    sourceFileName: varchar('source_file_name', {
      length: 255,
    }),

    sourceSha256: varchar('source_sha256', {
      length: 64,
    }),

    mappingRules: jsonb('mapping_rules')
      .$type<readonly string[]>()
      .default(sql`'[]'::jsonb`)
      .notNull(),

    activatedAt: timestamp('activated_at', {
      withTimezone: true,
      mode: 'date',
      precision: 3,
    }),

    revision: integer('revision').default(1).notNull(),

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
    uniqueIndex('digital_competency_framework_versions_framework_version_uq').on(
      table.frameworkId,
      table.version,
    ),

    index('digital_competency_framework_versions_status_idx').on(table.status),

    check(
      'digital_competency_framework_versions_version_not_blank',
      sql`length(trim(${table.version})) > 0`,
    ),

    check(
      'digital_competency_framework_versions_status_valid',
      sql`${table.status} in ('DRAFT', 'ACTIVE', 'RETIRED')`,
    ),

    check(
      'digital_competency_framework_versions_component_count_positive',
      sql`${table.expectedComponentCount} > 0`,
    ),

    check(
      'digital_competency_framework_versions_indicator_count_positive',
      sql`${table.expectedIndicatorCount} > 0`,
    ),

    check('digital_competency_framework_versions_revision_positive', sql`${table.revision} >= 1`),

    check(
      'digital_competency_framework_versions_activation_consistent',
      sql`(
          (${table.status} = 'DRAFT' and ${table.activatedAt} is null)
          or
          (${table.status} in ('ACTIVE', 'RETIRED') and ${table.activatedAt} is not null)
        )`,
    ),

    check(
      'digital_competency_framework_versions_sha256_format',
      sql`(
          ${table.sourceSha256} is null
          or
          ${table.sourceSha256} ~ '^[0-9a-f]{64}$'
        )`,
    ),
  ],
);

export const digitalCompetencyDomains = digitalCompetencySchema.table(
  'domains',
  {
    id: uuid('id').defaultRandom().primaryKey(),

    frameworkVersionId: uuid('framework_version_id')
      .notNull()
      .references(() => digitalCompetencyFrameworkVersions.id, {
        onDelete: 'restrict',
      }),

    code: varchar('code', {
      length: 16,
    }).notNull(),

    name: varchar('name', {
      length: 240,
    }).notNull(),

    sortOrder: integer('sort_order').notNull(),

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
    uniqueIndex('digital_competency_domains_version_code_uq').on(
      table.frameworkVersionId,
      table.code,
    ),

    index('digital_competency_domains_version_idx').on(table.frameworkVersionId),

    check('digital_competency_domains_code_not_blank', sql`length(trim(${table.code})) > 0`),

    check('digital_competency_domains_name_not_blank', sql`length(trim(${table.name})) > 0`),

    check('digital_competency_domains_sort_order_positive', sql`${table.sortOrder} > 0`),
  ],
);

export const digitalCompetencyComponents = digitalCompetencySchema.table(
  'components',
  {
    id: uuid('id').defaultRandom().primaryKey(),

    frameworkVersionId: uuid('framework_version_id')
      .notNull()
      .references(() => digitalCompetencyFrameworkVersions.id, {
        onDelete: 'restrict',
      }),

    domainId: uuid('domain_id')
      .notNull()
      .references(() => digitalCompetencyDomains.id, {
        onDelete: 'restrict',
      }),

    code: varchar('code', {
      length: 16,
    }).notNull(),

    name: varchar('name', {
      length: 240,
    }).notNull(),

    sortOrder: integer('sort_order').notNull(),

    mappingMetadata: jsonb('mapping_metadata')
      .$type<DigitalCompetencyComponentMappingMetadata>()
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
    uniqueIndex('digital_competency_components_version_code_uq').on(
      table.frameworkVersionId,
      table.code,
    ),

    index('digital_competency_components_domain_idx').on(table.domainId),

    check('digital_competency_components_code_not_blank', sql`length(trim(${table.code})) > 0`),

    check('digital_competency_components_name_not_blank', sql`length(trim(${table.name})) > 0`),

    check('digital_competency_components_sort_order_positive', sql`${table.sortOrder} > 0`),
  ],
);

export const digitalCompetencyIndicators = digitalCompetencySchema.table(
  'indicators',
  {
    id: uuid('id').defaultRandom().primaryKey(),

    frameworkId: uuid('framework_id')
      .notNull()
      .references(() => digitalCompetencyFrameworks.id, {
        onDelete: 'restrict',
      }),

    stableCode: varchar('stable_code', {
      length: 32,
    }).notNull(),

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
    uniqueIndex('digital_competency_indicators_framework_stable_code_uq').on(
      table.frameworkId,
      table.stableCode,
    ),

    check(
      'digital_competency_indicators_stable_code_not_blank',
      sql`length(trim(${table.stableCode})) > 0`,
    ),
  ],
);

export const digitalCompetencyIndicatorVersions = digitalCompetencySchema.table(
  'indicator_versions',
  {
    id: uuid('id').defaultRandom().primaryKey(),

    frameworkVersionId: uuid('framework_version_id')
      .notNull()
      .references(() => digitalCompetencyFrameworkVersions.id, {
        onDelete: 'restrict',
      }),

    indicatorId: uuid('indicator_id')
      .notNull()
      .references(() => digitalCompetencyIndicators.id, {
        onDelete: 'restrict',
      }),

    componentId: uuid('component_id')
      .notNull()
      .references(() => digitalCompetencyComponents.id, {
        onDelete: 'restrict',
      }),

    code: varchar('code', {
      length: 32,
    }).notNull(),

    gradeBand: varchar('grade_band', {
      length: 32,
    }).notNull(),

    proficiencyLevel: varchar('proficiency_level', {
      length: 32,
    }).notNull(),

    suffix: varchar('suffix', {
      length: 16,
    }).notNull(),

    description: text('description').notNull(),

    triggerKeywords: jsonb('trigger_keywords').$type<readonly string[]>().notNull(),

    sourceReference: text('source_reference').notNull(),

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
    uniqueIndex('digital_competency_indicator_versions_version_code_uq').on(
      table.frameworkVersionId,
      table.code,
    ),

    uniqueIndex('digital_competency_indicator_versions_version_indicator_uq').on(
      table.frameworkVersionId,
      table.indicatorId,
    ),

    index('digital_competency_indicator_versions_component_idx').on(table.componentId),

    check(
      'digital_competency_indicator_versions_code_not_blank',
      sql`length(trim(${table.code})) > 0`,
    ),

    check(
      'digital_competency_indicator_versions_grade_band_not_blank',
      sql`length(trim(${table.gradeBand})) > 0`,
    ),

    check(
      'digital_competency_indicator_versions_level_not_blank',
      sql`length(trim(${table.proficiencyLevel})) > 0`,
    ),

    check(
      'digital_competency_indicator_versions_suffix_not_blank',
      sql`length(trim(${table.suffix})) > 0`,
    ),

    check(
      'digital_competency_indicator_versions_description_not_blank',
      sql`length(trim(${table.description})) > 0`,
    ),

    check(
      'digital_competency_indicator_versions_source_not_blank',
      sql`length(trim(${table.sourceReference})) > 0`,
    ),
  ],
);

export type DigitalCompetencyFramework = typeof digitalCompetencyFrameworks.$inferSelect;

export type NewDigitalCompetencyFramework = typeof digitalCompetencyFrameworks.$inferInsert;

export type DigitalCompetencyFrameworkVersion =
  typeof digitalCompetencyFrameworkVersions.$inferSelect;

export type NewDigitalCompetencyFrameworkVersion =
  typeof digitalCompetencyFrameworkVersions.$inferInsert;

export type DigitalCompetencyDomain = typeof digitalCompetencyDomains.$inferSelect;

export type NewDigitalCompetencyDomain = typeof digitalCompetencyDomains.$inferInsert;

export type DigitalCompetencyComponent = typeof digitalCompetencyComponents.$inferSelect;

export type NewDigitalCompetencyComponent = typeof digitalCompetencyComponents.$inferInsert;

export type DigitalCompetencyIndicator = typeof digitalCompetencyIndicators.$inferSelect;

export type NewDigitalCompetencyIndicator = typeof digitalCompetencyIndicators.$inferInsert;

export type DigitalCompetencyIndicatorVersion =
  typeof digitalCompetencyIndicatorVersions.$inferSelect;

export type NewDigitalCompetencyIndicatorVersion =
  typeof digitalCompetencyIndicatorVersions.$inferInsert;
