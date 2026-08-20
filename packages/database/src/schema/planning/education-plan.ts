import { sql } from 'drizzle-orm';
import {
  check,
  date,
  foreignKey,
  index,
  integer,
  jsonb,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

import { schoolUnitMemberships } from '../identity-access/school-unit-membership.js';
import { schoolUnits } from '../organization/school-unit.js';
import { subjectGroups } from '../organization/subject-group.js';
import { planningSchema } from './schema.js';

export const educationPlanStatuses = ['DRAFT', 'FINALIZED'] as const;

export type EducationPlanStatus = (typeof educationPlanStatuses)[number];

export interface EducationPlanConditionsRecord {
  readonly internetAccess: 'NONE' | 'LIMITED' | 'STABLE';
  readonly studentDeviceAccess: 'NONE' | 'SHARED' | 'MOST_STUDENTS' | 'ONE_TO_ONE';
  readonly teacherDeviceAvailable: boolean;
  readonly classroomDisplayAvailable: boolean;
  readonly computerLabAvailable: boolean;
  readonly studentDigitalReadiness: 'LOW' | 'MIXED' | 'ADEQUATE' | 'HIGH';
  readonly classSize: number | null;
  readonly additionalNotes: string;
}

export interface EducationPlanPl3DistributionItemRecord {
  readonly lessonName: string;
  readonly periods: number;
  readonly timing: string;
  readonly teachingEquipment: string;
  readonly teachingLocation: string;
}

export interface EducationPlanPl3ElectiveTopicItemRecord {
  readonly topicName: string;
  readonly periods: number;
  readonly timing: string;
  readonly teachingEquipment: string;
  readonly teachingLocation: string;
}

export interface EducationPlanStructuredContentRecord {
  readonly schemaVersion: 'PL3/v1';
  readonly distribution: readonly EducationPlanPl3DistributionItemRecord[];
  readonly electiveTopics: readonly EducationPlanPl3ElectiveTopicItemRecord[];
  readonly otherDuties: readonly string[];
}

export const educationPlans = planningSchema.table(
  'education_plans',
  {
    id: uuid('id').defaultRandom().primaryKey(),

    schoolUnitId: uuid('school_unit_id')
      .notNull()
      .references(() => schoolUnits.id, {
        onDelete: 'restrict',
      }),

    ownerMembershipId: uuid('owner_membership_id')
      .notNull()
      .references(() => schoolUnitMemberships.id, {
        onDelete: 'restrict',
      }),

    previousPlanId: uuid('previous_plan_id'),

    planVersion: integer('plan_version').default(1).notNull(),

    title: varchar('title', {
      length: 240,
    }).notNull(),

    academicYear: varchar('academic_year', {
      length: 9,
    }).notNull(),

    subjectName: varchar('subject_name', {
      length: 160,
    }).notNull(),

    gradeLevel: integer('grade_level').notNull(),
    subjectGroupName: varchar('subject_group_name', {
      length: 240,
    }),

    signingPlace: varchar('signing_place', {
      length: 160,
    }),

    signingDate: date('signing_date', {
      mode: 'string',
    }),

    contentText: text('content_text'),

    conditions: jsonb('conditions').$type<EducationPlanConditionsRecord>(),

    structuredContent: jsonb('structured_content').$type<EducationPlanStructuredContentRecord>(),

    status: varchar('status', {
      length: 32,
      enum: educationPlanStatuses,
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
    index('education_plans_school_unit_idx').on(table.schoolUnitId),

    index('education_plans_owner_membership_idx').on(table.ownerMembershipId),

    index('education_plans_owner_academic_year_idx').on(
      table.ownerMembershipId,
      table.academicYear,
    ),

    foreignKey({
      columns: [table.previousPlanId],
      foreignColumns: [table.id],
      name: 'education_plans_previous_plan_fk',
    }).onDelete('restrict'),

    uniqueIndex('education_plans_previous_plan_unique')
      .on(table.previousPlanId)
      .where(sql`${table.previousPlanId} is not null`),

    check('education_plans_title_not_blank', sql`length(trim(${table.title})) > 0`),

    check('education_plans_subject_name_not_blank', sql`length(trim(${table.subjectName})) > 0`),

    check(
      'education_plans_academic_year_format_valid',
      sql`${table.academicYear} ~ '^[0-9]{4}-[0-9]{4}$'`,
    ),

    check(
      'education_plans_grade_level_valid',
      sql`${table.gradeLevel} >= 1 and ${table.gradeLevel} <= 12`,
    ),

    check(
      'education_plans_subject_group_name_not_blank',
      sql`${table.subjectGroupName} is null or length(trim(${table.subjectGroupName})) > 0`,
    ),

    check(
      'education_plans_signing_place_not_blank',
      sql`${table.signingPlace} is null or length(trim(${table.signingPlace})) > 0`,
    ),
    check('education_plans_status_valid', sql`${table.status} in ('DRAFT', 'FINALIZED')`),

    check('education_plans_revision_positive', sql`${table.revision} >= 1`),

    check('education_plans_plan_version_positive', sql`${table.planVersion} >= 1`),

    check(
      'education_plans_finalization_state_consistent',
      sql`(
          (${table.status} = 'FINALIZED' and ${table.finalizedAt} is not null)
          or
          (${table.status} = 'DRAFT' and ${table.finalizedAt} is null)
        )`,
    ),
  ],
);

export type EducationPlan = typeof educationPlans.$inferSelect;

export type NewEducationPlan = typeof educationPlans.$inferInsert;

export const educationPlanRevisionRequestStatuses = [
  'PENDING',
  'APPROVED',
  'REJECTED',
] as const;

export type EducationPlanRevisionRequestStatus =
  (typeof educationPlanRevisionRequestStatuses)[number];

export const educationPlanRevisionRequests = planningSchema.table(
  'education_plan_revision_requests',
  {
    id: uuid('id').defaultRandom().primaryKey(),

    schoolUnitId: uuid('school_unit_id')
      .notNull()
      .references(() => schoolUnits.id, {
        onDelete: 'restrict',
      }),

    sourceEducationPlanId: uuid('source_education_plan_id')
      .notNull()
      .references(() => educationPlans.id, {
        onDelete: 'restrict',
      }),

    sourcePlanRevision: integer('source_plan_revision').notNull(),

    sourceFinalizedAt: timestamp('source_finalized_at', {
      withTimezone: true,
      mode: 'date',
      precision: 3,
    }).notNull(),

    subjectGroupId: uuid('subject_group_id')
      .notNull()
      .references(() => subjectGroups.id, {
        onDelete: 'restrict',
      }),

    requesterMembershipId: uuid('requester_membership_id')
      .notNull()
      .references(() => schoolUnitMemberships.id, {
        onDelete: 'restrict',
      }),

    reason: text('reason').notNull(),

    status: varchar('status', {
      length: 16,
      enum: educationPlanRevisionRequestStatuses,
    })
      .default('PENDING')
      .notNull(),

    reviewerMembershipId: uuid('reviewer_membership_id').references(
      () => schoolUnitMemberships.id,
      {
        onDelete: 'restrict',
      },
    ),

    decisionNote: text('decision_note'),

    decidedAt: timestamp('decided_at', {
      withTimezone: true,
      mode: 'date',
      precision: 3,
    }),

    replacementEducationPlanId: uuid('replacement_education_plan_id').references(
      () => educationPlans.id,
      {
        onDelete: 'restrict',
      },
    ),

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
    index('education_plan_revision_requests_school_idx').on(table.schoolUnitId),

    index('education_plan_revision_requests_group_status_idx').on(
      table.subjectGroupId,
      table.status,
    ),

    index('education_plan_revision_requests_requester_idx').on(table.requesterMembershipId),

    index('education_plan_revision_requests_source_idx').on(table.sourceEducationPlanId),

    uniqueIndex('education_plan_revision_requests_pending_source_unique')
      .on(table.sourceEducationPlanId)
      .where(sql`${table.status} = 'PENDING'`),

    uniqueIndex('education_plan_revision_requests_replacement_unique')
      .on(table.replacementEducationPlanId)
      .where(sql`${table.replacementEducationPlanId} is not null`),

    check(
      'education_plan_revision_requests_reason_valid',
      sql`length(btrim(${table.reason})) between 1 and 4000`,
    ),

    check(
      'education_plan_revision_requests_decision_note_valid',
      sql`${table.decisionNote} is null or length(btrim(${table.decisionNote})) between 1 and 4000`,
    ),

    check(
      'education_plan_revision_requests_status_valid',
      sql`${table.status} in ('PENDING', 'APPROVED', 'REJECTED')`,
    ),

    check(
      'education_plan_revision_requests_source_revision_positive',
      sql`${table.sourcePlanRevision} >= 1`,
    ),

    check('education_plan_revision_requests_revision_positive', sql`${table.revision} >= 1`),

    check(
      'education_plan_revision_requests_state_consistent',
      sql`(
        (
          ${table.status} = 'PENDING'
          and ${table.reviewerMembershipId} is null
          and ${table.decidedAt} is null
          and ${table.replacementEducationPlanId} is null
        )
        or
        (
          ${table.status} = 'APPROVED'
          and ${table.reviewerMembershipId} is not null
          and ${table.decidedAt} is not null
          and ${table.replacementEducationPlanId} is not null
        )
        or
        (
          ${table.status} = 'REJECTED'
          and ${table.reviewerMembershipId} is not null
          and ${table.decidedAt} is not null
          and ${table.replacementEducationPlanId} is null
        )
      )`,
    ),
  ],
);

export type EducationPlanRevisionRequest =
  typeof educationPlanRevisionRequests.$inferSelect;

export type NewEducationPlanRevisionRequest =
  typeof educationPlanRevisionRequests.$inferInsert;
