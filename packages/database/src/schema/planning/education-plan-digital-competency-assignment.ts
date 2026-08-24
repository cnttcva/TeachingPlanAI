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

import { digitalCompetencyComponents } from '../digital-competency/catalog.js';
import { schoolUnitMemberships } from '../identity-access/school-unit-membership.js';
import { schoolUnits } from '../organization/school-unit.js';
import { educationPlanPedagogicalSuggestionReviews } from '../review/pedagogical-review.js';
import { educationPlans } from './education-plan.js';
import { planningSchema } from './schema.js';

export const educationPlanDigitalCompetencyAssignmentOrigins = [
  'AI_ACCEPTED',
  'TEACHER_MANUAL',
] as const;

export const educationPlanDigitalCompetencyAssignmentStates = ['ACTIVE', 'REMOVED'] as const;

export type EducationPlanDigitalCompetencyAssignmentOrigin =
  (typeof educationPlanDigitalCompetencyAssignmentOrigins)[number];

export type EducationPlanDigitalCompetencyAssignmentState =
  (typeof educationPlanDigitalCompetencyAssignmentStates)[number];

export const educationPlanDigitalCompetencyAssignments = planningSchema.table(
  'education_plan_digital_competency_assignments',
  {
    id: uuid('id').defaultRandom().primaryKey(),

    schoolUnitId: uuid('school_unit_id')
      .notNull()
      .references(() => schoolUnits.id, { onDelete: 'restrict' }),

    educationPlanId: uuid('education_plan_id')
      .notNull()
      .references(() => educationPlans.id, { onDelete: 'restrict' }),

    planRevision: integer('plan_revision').notNull(),

    targetKind: varchar('target_kind', {
      length: 32,
      enum: ['PL3_DISTRIBUTION'],
    })
      .default('PL3_DISTRIBUTION')
      .notNull(),

    distributionIndex: integer('distribution_index').notNull(),

    lessonNameSnapshot: varchar('lesson_name_snapshot', { length: 500 }).notNull(),

    digitalCompetencyComponentId: uuid('digital_competency_component_id')
      .notNull()
      .references(() => digitalCompetencyComponents.id, { onDelete: 'restrict' }),

    frameworkVersionSnapshot: varchar('framework_version_snapshot', { length: 64 }).notNull(),

    gradeBand: varchar('grade_band', {
      length: 8,
      enum: ['6-7', '8-9'],
    }).notNull(),

    proficiencyLevel: varchar('proficiency_level', {
      length: 8,
      enum: ['TC1', 'TC2'],
    }).notNull(),

    componentCodeSnapshot: varchar('component_code_snapshot', { length: 16 }).notNull(),

    componentNameSnapshot: varchar('component_name_snapshot', { length: 240 }).notNull(),

    origin: varchar('origin', {
      length: 24,
      enum: educationPlanDigitalCompetencyAssignmentOrigins,
    }).notNull(),

    state: varchar('state', {
      length: 16,
      enum: educationPlanDigitalCompetencyAssignmentStates,
    })
      .default('ACTIVE')
      .notNull(),

    subjectRequirementRefs: jsonb('subject_requirement_refs')
      .$type<readonly string[]>()
      .default(sql`'[]'::jsonb`)
      .notNull(),

    sourceReviewId: uuid('source_review_id').references(
      () => educationPlanPedagogicalSuggestionReviews.id,
      { onDelete: 'restrict' },
    ),

    sourceReviewRevision: integer('source_review_revision'),

    integrationSuggestion: text('integration_suggestion').notNull(),
    learningActivity: text('learning_activity').notNull(),
    studentDigitalAction: text('student_digital_action').notNull(),
    productEvidence: text('product_evidence').notNull(),
    assessmentSuggestion: text('assessment_suggestion').notNull(),
    rationale: text('rationale').notNull(),
    safetyEthicsNote: text('safety_ethics_note'),

    createdByMembershipId: uuid('created_by_membership_id')
      .notNull()
      .references(() => schoolUnitMemberships.id, { onDelete: 'restrict' }),

    updatedByMembershipId: uuid('updated_by_membership_id')
      .notNull()
      .references(() => schoolUnitMemberships.id, { onDelete: 'restrict' }),

    removedByMembershipId: uuid('removed_by_membership_id').references(
      () => schoolUnitMemberships.id,
      { onDelete: 'restrict' },
    ),

    removedAt: timestamp('removed_at', {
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
    index('edu_plan_dc_assignments_plan_revision_idx').on(
      table.schoolUnitId,
      table.educationPlanId,
      table.planRevision,
    ),

    index('edu_plan_dc_assignments_component_idx').on(
      table.digitalCompetencyComponentId,
    ),

    index('edu_plan_dc_assignments_created_by_idx').on(
      table.createdByMembershipId,
    ),

    uniqueIndex('edu_plan_dc_assignments_active_target_component_uq')
      .on(
        table.schoolUnitId,
        table.educationPlanId,
        table.planRevision,
        table.distributionIndex,
        table.digitalCompetencyComponentId,
      )
      .where(sql`${table.state} = 'ACTIVE'`),

    uniqueIndex('edu_plan_dc_assignments_source_review_uq')
      .on(table.sourceReviewId)
      .where(sql`${table.sourceReviewId} is not null`),

    check(
      'edu_plan_dc_assignments_plan_revision_positive',
      sql`${table.planRevision} >= 1`,
    ),

    check(
      'edu_plan_dc_assignments_distribution_index_nonnegative',
      sql`${table.distributionIndex} >= 0`,
    ),

    check(
      'edu_plan_dc_assignments_target_kind_valid',
      sql`${table.targetKind} = 'PL3_DISTRIBUTION'`,
    ),

    check(
      'edu_plan_dc_assignments_lesson_name_not_blank',
      sql`length(trim(${table.lessonNameSnapshot})) > 0`,
    ),

    check(
      'edu_plan_dc_assignments_framework_version_not_blank',
      sql`length(trim(${table.frameworkVersionSnapshot})) > 0`,
    ),

    check(
      'edu_plan_dc_assignments_grade_band_valid',
      sql`${table.gradeBand} in ('6-7', '8-9')`,
    ),

    check(
      'edu_plan_dc_assignments_proficiency_level_valid',
      sql`${table.proficiencyLevel} in ('TC1', 'TC2')`,
    ),

    check(
      'edu_plan_dc_assignments_component_code_not_blank',
      sql`length(trim(${table.componentCodeSnapshot})) > 0`,
    ),

    check(
      'edu_plan_dc_assignments_component_name_not_blank',
      sql`length(trim(${table.componentNameSnapshot})) > 0`,
    ),

    check(
      'edu_plan_dc_assignments_origin_valid',
      sql`${table.origin} in ('AI_ACCEPTED', 'TEACHER_MANUAL')`,
    ),

    check(
      'edu_plan_dc_assignments_state_valid',
      sql`${table.state} in ('ACTIVE', 'REMOVED')`,
    ),

    check(
      'edu_plan_dc_assignments_requirement_refs_array',
      sql`jsonb_typeof(${table.subjectRequirementRefs}) = 'array'`,
    ),

    check(
      'edu_plan_dc_assignments_source_review_revision_positive',
      sql`${table.sourceReviewRevision} is null or ${table.sourceReviewRevision} >= 1`,
    ),

    check(
      'edu_plan_dc_assignments_origin_consistent',
      sql`(
        (
          ${table.origin} = 'AI_ACCEPTED'
          and ${table.sourceReviewId} is not null
          and ${table.sourceReviewRevision} is not null
          and jsonb_array_length(${table.subjectRequirementRefs}) > 0
        )
        or
        (
          ${table.origin} = 'TEACHER_MANUAL'
          and ${table.sourceReviewId} is null
          and ${table.sourceReviewRevision} is null
        )
      )`,
    ),

    check(
      'edu_plan_dc_assignments_removal_consistent',
      sql`(
        (
          ${table.state} = 'ACTIVE'
          and ${table.removedAt} is null
          and ${table.removedByMembershipId} is null
        )
        or
        (
          ${table.state} = 'REMOVED'
          and ${table.removedAt} is not null
          and ${table.removedByMembershipId} is not null
        )
      )`,
    ),

    check(
      'edu_plan_dc_assignments_integration_suggestion_not_blank',
      sql`length(trim(${table.integrationSuggestion})) > 0`,
    ),

    check(
      'edu_plan_dc_assignments_learning_activity_not_blank',
      sql`length(trim(${table.learningActivity})) > 0`,
    ),

    check(
      'edu_plan_dc_assignments_student_action_not_blank',
      sql`length(trim(${table.studentDigitalAction})) > 0`,
    ),

    check(
      'edu_plan_dc_assignments_product_evidence_not_blank',
      sql`length(trim(${table.productEvidence})) > 0`,
    ),

    check(
      'edu_plan_dc_assignments_assessment_not_blank',
      sql`length(trim(${table.assessmentSuggestion})) > 0`,
    ),

    check(
      'edu_plan_dc_assignments_rationale_not_blank',
      sql`length(trim(${table.rationale})) > 0`,
    ),

    check(
      'edu_plan_dc_assignments_safety_note_not_blank',
      sql`${table.safetyEthicsNote} is null or length(trim(${table.safetyEthicsNote})) > 0`,
    ),

    check(
      'edu_plan_dc_assignments_revision_positive',
      sql`${table.revision} >= 1`,
    ),

    check(
      'edu_plan_dc_assignments_removed_time_order_valid',
      sql`${table.removedAt} is null or ${table.removedAt} >= ${table.createdAt}`,
    ),
  ],
);

export type EducationPlanDigitalCompetencyAssignmentRecord =
  typeof educationPlanDigitalCompetencyAssignments.$inferSelect;

export type NewEducationPlanDigitalCompetencyAssignmentRecord =
  typeof educationPlanDigitalCompetencyAssignments.$inferInsert;
