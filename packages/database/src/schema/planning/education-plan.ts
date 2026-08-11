import { sql } from 'drizzle-orm';
import {
  check,
  date,
  index,
  integer,
  jsonb,
  text,
  timestamp,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

import { schoolUnitMemberships } from '../identity-access/school-unit-membership.js';
import { schoolUnits } from '../organization/school-unit.js';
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
