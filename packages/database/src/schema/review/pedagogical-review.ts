import { sql } from 'drizzle-orm';
import { boolean, check, index, integer, jsonb, text, timestamp, uuid, varchar } from 'drizzle-orm/pg-core';

import { schoolUnitMemberships } from '../identity-access/school-unit-membership.js';
import { schoolUnits } from '../organization/school-unit.js';
import { educationPlans } from '../planning/education-plan.js';
import { reviewSchema } from './schema.js';

export const pedagogicalReviewRunStatuses = [
  'SUGGESTIONS_GENERATED',
  'INSUFFICIENT_BASIS',
] as const;

export const pedagogicalSuggestionReviewDecisions = ['PENDING', 'ACCEPTED', 'REJECTED'] as const;

export const pedagogicalIntegrationKinds = ['DIGITAL_COMPETENCY', 'AI_EDUCATION'] as const;

export interface EducationPlanPedagogicalReviewTargetRecord {
  readonly kind: 'PL3_DISTRIBUTION';
  readonly distributionIndex: number;
  readonly lessonNameSnapshot: string;
}

export const educationPlanPedagogicalReviewRuns = reviewSchema.table(
  'education_plan_pedagogical_review_runs',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    educationPlanId: uuid('education_plan_id')
      .notNull()
      .references(() => educationPlans.id, { onDelete: 'cascade' }),
    schoolUnitId: uuid('school_unit_id')
      .notNull()
      .references(() => schoolUnits.id, { onDelete: 'restrict' }),
    ownerMembershipId: uuid('owner_membership_id')
      .notNull()
      .references(() => schoolUnitMemberships.id, { onDelete: 'restrict' }),
    planRevision: integer('plan_revision').notNull(),
    resultStatus: varchar('result_status', {
      length: 32,
      enum: pedagogicalReviewRunStatuses,
    }).notNull(),
    integrationKind: varchar('integration_kind', {
      length: 32,
      enum: pedagogicalIntegrationKinds,
    }).notNull(),
    frameworkVersion: varchar('framework_version', { length: 32 }).notNull(),
    gradeBand: varchar('grade_band', {
      length: 8,
      enum: ['6-7', '8-9'],
    }),
    proficiencyLevel: varchar('proficiency_level', {
      length: 8,
      enum: ['TC1', 'TC2'],
    }),
    mappingRules: jsonb('mapping_rules').$type<readonly string[]>().notNull(),
    createdAt: timestamp('created_at', {
      withTimezone: true,
      mode: 'date',
      precision: 3,
    })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index('pedagogical_review_runs_plan_created_idx').on(table.educationPlanId, table.createdAt),
    index('pedagogical_review_runs_plan_kind_created_idx').on(
      table.educationPlanId,
      table.integrationKind,
      table.createdAt,
    ),
    index('pedagogical_review_runs_owner_idx').on(table.schoolUnitId, table.ownerMembershipId),
    check('pedagogical_review_runs_plan_revision_positive', sql`${table.planRevision} >= 1`),
    check(
      'pedagogical_review_runs_result_status_valid',
      sql`${table.resultStatus} in ('SUGGESTIONS_GENERATED', 'INSUFFICIENT_BASIS')`,
    ),
    check(
      'pedagogical_review_runs_integration_kind_valid',
      sql`${table.integrationKind} in ('DIGITAL_COMPETENCY', 'AI_EDUCATION')`,
    ),
    check(
      'pedagogical_review_runs_domain_context_consistent',
      sql`(
        (${table.integrationKind} = 'DIGITAL_COMPETENCY'
          and ${table.gradeBand} in ('6-7', '8-9')
          and ${table.proficiencyLevel} in ('TC1', 'TC2'))
        or
        (${table.integrationKind} = 'AI_EDUCATION'
          and ${table.gradeBand} is null
          and ${table.proficiencyLevel} is null)
      )`,
    ),
  ],
);

export const educationPlanPedagogicalSuggestionReviews = reviewSchema.table(
  'education_plan_pedagogical_suggestion_reviews',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    reviewRunId: uuid('review_run_id')
      .notNull()
      .references(() => educationPlanPedagogicalReviewRuns.id, { onDelete: 'cascade' }),
    educationPlanId: uuid('education_plan_id')
      .notNull()
      .references(() => educationPlans.id, { onDelete: 'cascade' }),
    candidate: jsonb('candidate').$type<Record<string, unknown>>().notNull(),
    target: jsonb('target').$type<EducationPlanPedagogicalReviewTargetRecord>(),
    legacyTargetMissing: boolean('legacy_target_missing').default(false).notNull(),
    integrationSuggestion: text('integration_suggestion').notNull(),
    learningActivity: text('learning_activity').notNull(),
    studentDigitalAction: text('student_digital_action').notNull(),
    studentAction: text('student_action').notNull(),
    safetyEthicsNote: text('safety_ethics_note'),
    productEvidence: text('product_evidence').notNull(),
    assessmentSuggestion: text('assessment_suggestion').notNull(),
    rationale: text('rationale').notNull(),
    decision: varchar('decision', {
      length: 16,
      enum: pedagogicalSuggestionReviewDecisions,
    })
      .default('PENDING')
      .notNull(),
    revision: integer('revision').default(1).notNull(),
    decidedAt: timestamp('decided_at', {
      withTimezone: true,
      mode: 'date',
      precision: 3,
    }),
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
    index('pedagogical_suggestion_reviews_run_idx').on(table.reviewRunId),
    index('pedagogical_suggestion_reviews_plan_idx').on(table.educationPlanId),
    check('pedagogical_suggestion_reviews_revision_positive', sql`${table.revision} >= 1`),
    check(
      'pedagogical_suggestion_reviews_decision_valid',
      sql`${table.decision} in ('PENDING', 'ACCEPTED', 'REJECTED')`,
    ),
    check(
      'pedagogical_suggestion_reviews_decision_state_consistent',
      sql`(
        (${table.decision} = 'PENDING' and ${table.decidedAt} is null)
        or
        (${table.decision} in ('ACCEPTED', 'REJECTED') and ${table.decidedAt} is not null)
      )`,
    ),
  ],
);

export type EducationPlanPedagogicalReviewRun =
  typeof educationPlanPedagogicalReviewRuns.$inferSelect;

export type EducationPlanPedagogicalSuggestionReview =
  typeof educationPlanPedagogicalSuggestionReviews.$inferSelect;
