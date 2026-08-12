import { sql } from 'drizzle-orm';
import { check, index, integer, timestamp, uniqueIndex, uuid, varchar } from 'drizzle-orm/pg-core';

import { schoolUnitMemberships } from '../identity-access/school-unit-membership.js';
import { subjectGroups } from '../organization/subject-group.js';
import { schoolUnits } from '../organization/school-unit.js';
import { educationPlans } from './education-plan.js';
import { planningSchema } from './schema.js';

export const subjectGroupPlanStatuses = ['DRAFT', 'FINALIZED'] as const;

export type SubjectGroupPlanStatus = (typeof subjectGroupPlanStatuses)[number];

export const subjectGroupPlans = planningSchema.table(
  'subject_group_plans',
  {
    id: uuid('id').defaultRandom().primaryKey(),

    schoolUnitId: uuid('school_unit_id')
      .notNull()
      .references(() => schoolUnits.id, {
        onDelete: 'restrict',
      }),

    subjectGroupId: uuid('subject_group_id')
      .notNull()
      .references(() => subjectGroups.id, {
        onDelete: 'restrict',
      }),

    ownerMembershipId: uuid('owner_membership_id')
      .notNull()
      .references(() => schoolUnitMemberships.id, {
        onDelete: 'restrict',
      }),

    academicYear: varchar('academic_year', {
      length: 9,
    }).notNull(),

    status: varchar('status', {
      length: 32,
      enum: subjectGroupPlanStatuses,
    })
      .default('DRAFT')
      .notNull(),

    finalizedAt: timestamp('finalized_at', {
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
    uniqueIndex('subject_group_plans_group_academic_year_unique').on(
      table.subjectGroupId,
      table.academicYear,
    ),

    index('subject_group_plans_school_year_idx').on(table.schoolUnitId, table.academicYear),

    index('subject_group_plans_owner_idx').on(table.ownerMembershipId),

    check(
      'subject_group_plans_academic_year_format_valid',
      sql`${table.academicYear} ~ '^[0-9]{4}-[0-9]{4}$'`,
    ),

    check('subject_group_plans_status_valid', sql`${table.status} in ('DRAFT', 'FINALIZED')`),

    check('subject_group_plans_revision_positive', sql`${table.revision} >= 1`),

    check(
      'subject_group_plans_finalization_state_consistent',
      sql`(
        (${table.status} = 'FINALIZED' and ${table.finalizedAt} is not null)
        or
        (${table.status} = 'DRAFT' and ${table.finalizedAt} is null)
      )`,
    ),
  ],
);

export const subjectGroupPlanSources = planningSchema.table(
  'subject_group_plan_sources',
  {
    id: uuid('id').defaultRandom().primaryKey(),

    subjectGroupPlanId: uuid('subject_group_plan_id')
      .notNull()
      .references(() => subjectGroupPlans.id, {
        onDelete: 'cascade',
      }),

    educationPlanId: uuid('education_plan_id')
      .notNull()
      .references(() => educationPlans.id, {
        onDelete: 'restrict',
      }),

    sourceRevision: integer('source_revision').notNull(),

    sourceFinalizedAt: timestamp('source_finalized_at', {
      withTimezone: true,
      mode: 'date',
      precision: 3,
    }).notNull(),

    addedByMembershipId: uuid('added_by_membership_id')
      .notNull()
      .references(() => schoolUnitMemberships.id, {
        onDelete: 'restrict',
      }),

    createdAt: timestamp('created_at', {
      withTimezone: true,
      mode: 'date',
      precision: 3,
    })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex('subject_group_plan_sources_plan_education_unique').on(
      table.subjectGroupPlanId,
      table.educationPlanId,
    ),

    index('subject_group_plan_sources_education_idx').on(table.educationPlanId),

    check('subject_group_plan_sources_revision_positive', sql`${table.sourceRevision} >= 1`),
  ],
);

export const subjectGroupPlanResolutions = planningSchema.table(
  'subject_group_plan_resolutions',
  {
    id: uuid('id').defaultRandom().primaryKey(),

    subjectGroupPlanId: uuid('subject_group_plan_id')
      .notNull()
      .references(() => subjectGroupPlans.id, {
        onDelete: 'cascade',
      }),

    subjectName: varchar('subject_name', {
      length: 160,
    }).notNull(),

    gradeLevel: integer('grade_level').notNull(),

    selectedEducationPlanId: uuid('selected_education_plan_id')
      .notNull()
      .references(() => educationPlans.id, {
        onDelete: 'restrict',
      }),

    selectedSourceRevision: integer('selected_source_revision').notNull(),

    selectedSourceFinalizedAt: timestamp('selected_source_finalized_at', {
      withTimezone: true,
      mode: 'date',
      precision: 3,
    }).notNull(),

    resolvedByMembershipId: uuid('resolved_by_membership_id')
      .notNull()
      .references(() => schoolUnitMemberships.id, {
        onDelete: 'restrict',
      }),

    resolvedAt: timestamp('resolved_at', {
      withTimezone: true,
      mode: 'date',
      precision: 3,
    })
      .defaultNow()
      .notNull(),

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
    uniqueIndex('subject_group_plan_resolutions_plan_subject_grade_unique').on(
      table.subjectGroupPlanId,
      table.subjectName,
      table.gradeLevel,
    ),

    index('subject_group_plan_resolutions_selected_education_idx').on(
      table.selectedEducationPlanId,
    ),

    index('subject_group_plan_resolutions_resolved_by_idx').on(table.resolvedByMembershipId),

    check(
      'subject_group_plan_resolutions_subject_name_not_blank',
      sql`length(trim(${table.subjectName})) > 0`,
    ),

    check(
      'subject_group_plan_resolutions_grade_level_valid',
      sql`${table.gradeLevel} >= 1 and ${table.gradeLevel} <= 12`,
    ),

    check(
      'subject_group_plan_resolutions_selected_source_revision_positive',
      sql`${table.selectedSourceRevision} >= 1`,
    ),

    check('subject_group_plan_resolutions_revision_positive', sql`${table.revision} >= 1`),
  ],
);

export type SubjectGroupPlanRecord = typeof subjectGroupPlans.$inferSelect;
export type NewSubjectGroupPlanRecord = typeof subjectGroupPlans.$inferInsert;

export type SubjectGroupPlanSourceRecord = typeof subjectGroupPlanSources.$inferSelect;

export type NewSubjectGroupPlanSourceRecord = typeof subjectGroupPlanSources.$inferInsert;

export type SubjectGroupPlanResolutionRecord = typeof subjectGroupPlanResolutions.$inferSelect;

export type NewSubjectGroupPlanResolutionRecord = typeof subjectGroupPlanResolutions.$inferInsert;
