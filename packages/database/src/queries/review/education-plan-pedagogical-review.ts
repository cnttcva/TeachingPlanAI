import { and, desc, eq, sql } from 'drizzle-orm';

import type { EducationPlanConditionsRecord } from '../../schema/planning/education-plan.js';
import { educationPlans } from '../../schema/planning/education-plan.js';
import {
  educationPlanPedagogicalReviewRuns,
  educationPlanPedagogicalSuggestionReviews,
  type EducationPlanPedagogicalReviewRun,
  type EducationPlanPedagogicalReviewTargetRecord,
  type EducationPlanPedagogicalSuggestionReview,
} from '../../schema/review/pedagogical-review.js';
import type { readEducationPlanById } from '../planning/read-education-plan.js';

type Database = Parameters<typeof readEducationPlanById>[0];

export interface EducationPlanPedagogicalReviewScope {
  readonly educationPlanId: string;
  readonly schoolUnitId: string;
  readonly ownerMembershipId: string;
  readonly integrationKind: 'DIGITAL_COMPETENCY' | 'AI_EDUCATION';
}

export interface EducationPlanPedagogicalReviewExpectedPlan {
  readonly planRevision?: number;
  readonly subjectName: string;
  readonly gradeLevel: number;
  readonly contentText?: string;
  readonly conditions: EducationPlanConditionsRecord;
}

export interface PersistEducationPlanPedagogicalSuggestion {
  readonly candidate: Record<string, unknown>;
  readonly target: EducationPlanPedagogicalReviewTargetRecord | null;
  readonly integrationSuggestion: string;
  readonly learningActivity: string;
  readonly studentDigitalAction: string;
  readonly studentAction: string;
  readonly safetyEthicsNote: string | null;
  readonly productEvidence: string;
  readonly assessmentSuggestion: string;
  readonly rationale: string;
}

export interface PersistEducationPlanPedagogicalReviewRunInput {
  readonly scope: EducationPlanPedagogicalReviewScope;
  readonly expectedPlan: EducationPlanPedagogicalReviewExpectedPlan;
  readonly resultStatus: 'SUGGESTIONS_GENERATED' | 'INSUFFICIENT_BASIS';
  readonly frameworkVersion: string;
  readonly gradeBand: '6-7' | '8-9' | null;
  readonly proficiencyLevel: 'TC1' | 'TC2' | null;
  readonly mappingRules: readonly string[];
  readonly suggestions: readonly PersistEducationPlanPedagogicalSuggestion[];
  readonly createdAt: Date;
}

export interface EditEducationPlanPedagogicalSuggestionReviewInput extends EducationPlanPedagogicalReviewScope {
  readonly reviewId: string;
  readonly integrationSuggestion: string;
  readonly learningActivity: string;
  readonly studentDigitalAction: string;
  readonly studentAction: string;
  readonly safetyEthicsNote: string | null;
  readonly target: EducationPlanPedagogicalReviewTargetRecord | null;
  readonly productEvidence: string;
  readonly assessmentSuggestion: string;
  readonly rationale: string;
  readonly updatedAt: Date;
}

export interface DecideEducationPlanPedagogicalSuggestionReviewInput extends EducationPlanPedagogicalReviewScope {
  readonly reviewId: string;
  readonly decision: 'ACCEPTED' | 'REJECTED';
  readonly target: EducationPlanPedagogicalReviewTargetRecord | null;
  readonly decidedAt: Date;
}

export interface FinalizeEducationPlanWithPedagogicalReviewInput extends EducationPlanPedagogicalReviewScope {
  readonly finalizedAt: Date;
}

export interface DatabaseEducationPlanPedagogicalReview {
  readonly run: EducationPlanPedagogicalReviewRun;
  readonly suggestions: readonly EducationPlanPedagogicalSuggestionReview[];
}

export type PersistEducationPlanPedagogicalReviewRunResult =
  | { readonly kind: 'OK'; readonly value: DatabaseEducationPlanPedagogicalReview }
  | {
      readonly kind:
        | 'PLAN_NOT_FOUND'
        | 'PLAN_FINALIZED'
        | 'PLAN_CHANGED'
        | 'REVIEW_TARGET_INVALID';
    };

export type ReadLatestEducationPlanPedagogicalReviewResult =
  | { readonly kind: 'OK'; readonly value: DatabaseEducationPlanPedagogicalReview }
  | { readonly kind: 'PLAN_NOT_FOUND' | 'REVIEW_NOT_FOUND' };

export type UpdateEducationPlanPedagogicalSuggestionReviewResult =
  | { readonly kind: 'OK'; readonly value: DatabaseEducationPlanPedagogicalReview }
  | {
      readonly kind:
        | 'PLAN_NOT_FOUND'
        | 'PLAN_FINALIZED'
        | 'REVIEW_NOT_FOUND'
        | 'REVIEW_STALE'
        | 'REVIEW_TARGET_INVALID';
    };

export type FinalizeEducationPlanWithPedagogicalReviewResult =
  | { readonly kind: 'OK'; readonly value: typeof educationPlans.$inferSelect }
  | {
      readonly kind:
        | 'PLAN_NOT_FOUND'
        | 'PLAN_FINALIZED'
        | 'INPUT_INCOMPLETE'
        | 'REVIEW_REQUIRED'
        | 'REVIEW_STALE'
        | 'PENDING_REVIEWS'
        | 'REVIEW_TARGET_INVALID'
        | 'PLAN_CHANGED';
    };

function conditionsEqual(
  left: EducationPlanConditionsRecord | null,
  right: EducationPlanConditionsRecord,
): boolean {
  return (
    left !== null &&
    left.internetAccess === right.internetAccess &&
    left.studentDeviceAccess === right.studentDeviceAccess &&
    left.teacherDeviceAvailable === right.teacherDeviceAvailable &&
    left.classroomDisplayAvailable === right.classroomDisplayAvailable &&
    left.computerLabAvailable === right.computerLabAvailable &&
    left.studentDigitalReadiness === right.studentDigitalReadiness &&
    left.classSize === right.classSize &&
    left.additionalNotes === right.additionalNotes
  );
}

function expectedPlanMatches(
  plan: typeof educationPlans.$inferSelect,
  expected: EducationPlanPedagogicalReviewExpectedPlan,
): boolean {
  return (
    (expected.planRevision === undefined || plan.revision === expected.planRevision) &&
    plan.subjectName === expected.subjectName &&
    plan.gradeLevel === expected.gradeLevel &&
    (expected.contentText === undefined || plan.contentText === expected.contentText) &&
    conditionsEqual(plan.conditions, expected.conditions)
  );
}

function targetMatchesStructuredContent(
  plan: typeof educationPlans.$inferSelect,
  target: EducationPlanPedagogicalReviewTargetRecord,
): boolean {
  if (
    target.kind !== 'PL3_DISTRIBUTION' ||
    !Number.isInteger(target.distributionIndex) ||
    target.distributionIndex < 0 ||
    target.lessonNameSnapshot.trim().length === 0 ||
    target.lessonNameSnapshot.length > 500
  ) {
    return false;
  }

  const distributionItem = plan.structuredContent?.distribution[target.distributionIndex];

  return (
    distributionItem !== undefined && distributionItem.lessonName === target.lessonNameSnapshot
  );
}

export async function persistEducationPlanPedagogicalReviewRun(
  database: Database,
  input: PersistEducationPlanPedagogicalReviewRunInput,
): Promise<PersistEducationPlanPedagogicalReviewRunResult> {
  return await database.transaction(async (transaction) => {
    const [plan] = await transaction
      .select()
      .from(educationPlans)
      .where(
        and(
          eq(educationPlans.id, input.scope.educationPlanId),
          eq(educationPlans.schoolUnitId, input.scope.schoolUnitId),
          eq(educationPlans.ownerMembershipId, input.scope.ownerMembershipId),
        ),
      )
      .limit(1);

    if (plan === undefined) {
      return { kind: 'PLAN_NOT_FOUND' };
    }

    if (plan.status === 'FINALIZED') {
      return { kind: 'PLAN_FINALIZED' };
    }

    if (!expectedPlanMatches(plan, input.expectedPlan)) {
      return { kind: 'PLAN_CHANGED' };
    }

    if (
      input.suggestions.some(
        (suggestion) =>
          suggestion.target !== null && !targetMatchesStructuredContent(plan, suggestion.target),
      )
    ) {
      return { kind: 'REVIEW_TARGET_INVALID' };
    }

    const [run] = await transaction
      .insert(educationPlanPedagogicalReviewRuns)
      .values({
        educationPlanId: input.scope.educationPlanId,
        schoolUnitId: input.scope.schoolUnitId,
        ownerMembershipId: input.scope.ownerMembershipId,
        planRevision: plan.revision,
        resultStatus: input.resultStatus,
        integrationKind: input.scope.integrationKind,
        frameworkVersion: input.frameworkVersion,
        gradeBand: input.gradeBand,
        proficiencyLevel: input.proficiencyLevel,
        mappingRules: input.mappingRules,
        createdAt: input.createdAt,
      })
      .returning();

    if (run === undefined) {
      throw new Error('Pedagogical review run insert returned no row.');
    }

    let suggestions: readonly EducationPlanPedagogicalSuggestionReview[] = [];

    if (input.suggestions.length > 0) {
      suggestions = await transaction
        .insert(educationPlanPedagogicalSuggestionReviews)
        .values(
          input.suggestions.map((suggestion) => ({
            reviewRunId: run.id,
            educationPlanId: input.scope.educationPlanId,
            candidate: suggestion.candidate,
            target: suggestion.target,
            integrationSuggestion: suggestion.integrationSuggestion,
            learningActivity: suggestion.learningActivity,
            studentDigitalAction: suggestion.studentDigitalAction,
            studentAction: suggestion.studentAction,
            safetyEthicsNote: suggestion.safetyEthicsNote,
            productEvidence: suggestion.productEvidence,
            assessmentSuggestion: suggestion.assessmentSuggestion,
            rationale: suggestion.rationale,
            decision: 'PENDING' as const,
            revision: 1,
            decidedAt: null,
            createdAt: input.createdAt,
            updatedAt: input.createdAt,
          })),
        )
        .returning();
    }

    return {
      kind: 'OK',
      value: { run, suggestions },
    };
  });
}

export async function readLatestEducationPlanPedagogicalReview(
  database: Database,
  scope: EducationPlanPedagogicalReviewScope,
): Promise<ReadLatestEducationPlanPedagogicalReviewResult> {
  const [plan] = await database
    .select({ id: educationPlans.id })
    .from(educationPlans)
    .where(
      and(
        eq(educationPlans.id, scope.educationPlanId),
        eq(educationPlans.schoolUnitId, scope.schoolUnitId),
        eq(educationPlans.ownerMembershipId, scope.ownerMembershipId),
      ),
    )
    .limit(1);

  if (plan === undefined) {
    return { kind: 'PLAN_NOT_FOUND' };
  }

  const [run] = await database
    .select()
    .from(educationPlanPedagogicalReviewRuns)
    .where(
      and(
        eq(educationPlanPedagogicalReviewRuns.educationPlanId, scope.educationPlanId),
        eq(educationPlanPedagogicalReviewRuns.schoolUnitId, scope.schoolUnitId),
        eq(educationPlanPedagogicalReviewRuns.ownerMembershipId, scope.ownerMembershipId),
        eq(educationPlanPedagogicalReviewRuns.integrationKind, scope.integrationKind),
      ),
    )
    .orderBy(
      desc(educationPlanPedagogicalReviewRuns.createdAt),
      desc(educationPlanPedagogicalReviewRuns.id),
    )
    .limit(1);

  if (run === undefined) {
    return { kind: 'REVIEW_NOT_FOUND' };
  }

  const suggestions = await database
    .select()
    .from(educationPlanPedagogicalSuggestionReviews)
    .where(eq(educationPlanPedagogicalSuggestionReviews.reviewRunId, run.id))
    .orderBy(
      educationPlanPedagogicalSuggestionReviews.createdAt,
      educationPlanPedagogicalSuggestionReviews.id,
    );

  return {
    kind: 'OK',
    value: { run, suggestions },
  };
}

export async function editEducationPlanPedagogicalSuggestionReview(
  database: Database,
  input: EditEducationPlanPedagogicalSuggestionReviewInput,
): Promise<UpdateEducationPlanPedagogicalSuggestionReviewResult> {
  return await database.transaction(async (transaction) => {
    const [plan] = await transaction
      .select()
      .from(educationPlans)
      .where(
        and(
          eq(educationPlans.id, input.educationPlanId),
          eq(educationPlans.schoolUnitId, input.schoolUnitId),
          eq(educationPlans.ownerMembershipId, input.ownerMembershipId),
        ),
      )
      .limit(1);

    if (plan === undefined) {
      return { kind: 'PLAN_NOT_FOUND' };
    }

    if (plan.status === 'FINALIZED') {
      return { kind: 'PLAN_FINALIZED' };
    }

    const [run] = await transaction
      .select()
      .from(educationPlanPedagogicalReviewRuns)
      .where(
        and(
          eq(educationPlanPedagogicalReviewRuns.educationPlanId, input.educationPlanId),
          eq(educationPlanPedagogicalReviewRuns.schoolUnitId, input.schoolUnitId),
          eq(educationPlanPedagogicalReviewRuns.ownerMembershipId, input.ownerMembershipId),
          eq(educationPlanPedagogicalReviewRuns.integrationKind, input.integrationKind),
        ),
      )
      .orderBy(
        desc(educationPlanPedagogicalReviewRuns.createdAt),
        desc(educationPlanPedagogicalReviewRuns.id),
      )
      .limit(1);

    if (run === undefined) {
      return { kind: 'REVIEW_NOT_FOUND' };
    }

    if (run.planRevision !== plan.revision) {
      return { kind: 'REVIEW_STALE' };
    }

    const [review] = await transaction
      .select({
        id: educationPlanPedagogicalSuggestionReviews.id,
        target: educationPlanPedagogicalSuggestionReviews.target,
      })
      .from(educationPlanPedagogicalSuggestionReviews)
      .where(
        and(
          eq(educationPlanPedagogicalSuggestionReviews.id, input.reviewId),
          eq(educationPlanPedagogicalSuggestionReviews.reviewRunId, run.id),
          eq(educationPlanPedagogicalSuggestionReviews.educationPlanId, input.educationPlanId),
        ),
      )
      .limit(1);

    if (review === undefined) {
      return { kind: 'REVIEW_NOT_FOUND' };
    }

    if (input.target !== null && !targetMatchesStructuredContent(plan, input.target)) {
      return { kind: 'REVIEW_TARGET_INVALID' };
    }

    await transaction
      .update(educationPlanPedagogicalSuggestionReviews)
      .set({
        integrationSuggestion: input.integrationSuggestion,
        learningActivity: input.learningActivity,
        studentDigitalAction: input.studentDigitalAction,
        studentAction: input.studentAction,
        safetyEthicsNote: input.safetyEthicsNote,
        productEvidence: input.productEvidence,
        assessmentSuggestion: input.assessmentSuggestion,
        rationale: input.rationale,
        target: input.target,
        decision: 'PENDING',
        decidedAt: null,
        revision: sql`${educationPlanPedagogicalSuggestionReviews.revision} + 1`,
        updatedAt: input.updatedAt,
      })
      .where(eq(educationPlanPedagogicalSuggestionReviews.id, input.reviewId));

    const suggestions = await transaction
      .select()
      .from(educationPlanPedagogicalSuggestionReviews)
      .where(eq(educationPlanPedagogicalSuggestionReviews.reviewRunId, run.id))
      .orderBy(
        educationPlanPedagogicalSuggestionReviews.createdAt,
        educationPlanPedagogicalSuggestionReviews.id,
      );

    return { kind: 'OK', value: { run, suggestions } };
  });
}

export async function decideEducationPlanPedagogicalSuggestionReview(
  database: Database,
  input: DecideEducationPlanPedagogicalSuggestionReviewInput,
): Promise<UpdateEducationPlanPedagogicalSuggestionReviewResult> {
  return await database.transaction(async (transaction) => {
    const [plan] = await transaction
      .select()
      .from(educationPlans)
      .where(
        and(
          eq(educationPlans.id, input.educationPlanId),
          eq(educationPlans.schoolUnitId, input.schoolUnitId),
          eq(educationPlans.ownerMembershipId, input.ownerMembershipId),
        ),
      )
      .limit(1);

    if (plan === undefined) {
      return { kind: 'PLAN_NOT_FOUND' };
    }

    if (plan.status === 'FINALIZED') {
      return { kind: 'PLAN_FINALIZED' };
    }

    const [run] = await transaction
      .select()
      .from(educationPlanPedagogicalReviewRuns)
      .where(
        and(
          eq(educationPlanPedagogicalReviewRuns.educationPlanId, input.educationPlanId),
          eq(educationPlanPedagogicalReviewRuns.schoolUnitId, input.schoolUnitId),
          eq(educationPlanPedagogicalReviewRuns.ownerMembershipId, input.ownerMembershipId),
          eq(educationPlanPedagogicalReviewRuns.integrationKind, input.integrationKind),
        ),
      )
      .orderBy(
        desc(educationPlanPedagogicalReviewRuns.createdAt),
        desc(educationPlanPedagogicalReviewRuns.id),
      )
      .limit(1);

    if (run === undefined) {
      return { kind: 'REVIEW_NOT_FOUND' };
    }

    if (run.planRevision !== plan.revision) {
      return { kind: 'REVIEW_STALE' };
    }

    const [review] = await transaction
      .select({ id: educationPlanPedagogicalSuggestionReviews.id })
      .from(educationPlanPedagogicalSuggestionReviews)
      .where(
        and(
          eq(educationPlanPedagogicalSuggestionReviews.id, input.reviewId),
          eq(educationPlanPedagogicalSuggestionReviews.reviewRunId, run.id),
          eq(educationPlanPedagogicalSuggestionReviews.educationPlanId, input.educationPlanId),
        ),
      )
      .limit(1);

    if (review === undefined) {
      return { kind: 'REVIEW_NOT_FOUND' };
    }

    if (
      input.decision === 'ACCEPTED' &&
      (input.target === null || !targetMatchesStructuredContent(plan, input.target))
    ) {
      return { kind: 'REVIEW_TARGET_INVALID' };
    }

    await transaction
      .update(educationPlanPedagogicalSuggestionReviews)
      .set({
        target: input.decision === 'ACCEPTED' ? input.target : null,
        decision: input.decision,
        decidedAt: input.decidedAt,
        revision: sql`${educationPlanPedagogicalSuggestionReviews.revision} + 1`,
        updatedAt: input.decidedAt,
      })
      .where(eq(educationPlanPedagogicalSuggestionReviews.id, input.reviewId));

    const suggestions = await transaction
      .select()
      .from(educationPlanPedagogicalSuggestionReviews)
      .where(eq(educationPlanPedagogicalSuggestionReviews.reviewRunId, run.id))
      .orderBy(
        educationPlanPedagogicalSuggestionReviews.createdAt,
        educationPlanPedagogicalSuggestionReviews.id,
      );

    return { kind: 'OK', value: { run, suggestions } };
  });
}

export async function finalizeEducationPlanWithPedagogicalReview(
  database: Database,
  input: FinalizeEducationPlanWithPedagogicalReviewInput,
): Promise<FinalizeEducationPlanWithPedagogicalReviewResult> {
  return await database.transaction(async (transaction) => {
    const [plan] = await transaction
      .select()
      .from(educationPlans)
      .where(
        and(
          eq(educationPlans.id, input.educationPlanId),
          eq(educationPlans.schoolUnitId, input.schoolUnitId),
          eq(educationPlans.ownerMembershipId, input.ownerMembershipId),
        ),
      )
      .limit(1);

    if (plan === undefined) {
      return { kind: 'PLAN_NOT_FOUND' };
    }

    if (plan.status === 'FINALIZED') {
      return { kind: 'PLAN_FINALIZED' };
    }

    if (
      plan.contentText === null ||
      plan.contentText.trim().length === 0 ||
      plan.conditions === null ||
      plan.subjectGroupName === null ||
      plan.subjectGroupName.trim().length === 0 ||
      plan.signingPlace === null ||
      plan.signingPlace.trim().length === 0 ||
      plan.signingDate === null
    ) {
      return { kind: 'INPUT_INCOMPLETE' };
    }

    const [run] = await transaction
      .select()
      .from(educationPlanPedagogicalReviewRuns)
      .where(
        and(
          eq(educationPlanPedagogicalReviewRuns.educationPlanId, input.educationPlanId),
          eq(educationPlanPedagogicalReviewRuns.schoolUnitId, input.schoolUnitId),
          eq(educationPlanPedagogicalReviewRuns.ownerMembershipId, input.ownerMembershipId),
          eq(educationPlanPedagogicalReviewRuns.integrationKind, input.integrationKind),
        ),
      )
      .orderBy(
        desc(educationPlanPedagogicalReviewRuns.createdAt),
        desc(educationPlanPedagogicalReviewRuns.id),
      )
      .limit(1);

    if (run === undefined) {
      return { kind: 'REVIEW_REQUIRED' };
    }

    if (run.planRevision !== plan.revision) {
      return { kind: 'REVIEW_STALE' };
    }

    if (run.resultStatus === 'SUGGESTIONS_GENERATED') {
      const reviews = await transaction
        .select({
          decision: educationPlanPedagogicalSuggestionReviews.decision,
          target: educationPlanPedagogicalSuggestionReviews.target,
        })
        .from(educationPlanPedagogicalSuggestionReviews)
        .where(eq(educationPlanPedagogicalSuggestionReviews.reviewRunId, run.id));

      if (reviews.length === 0 || reviews.some((review) => review.decision === 'PENDING')) {
        return { kind: 'PENDING_REVIEWS' };
      }

      if (
        reviews.some(
          (review) =>
            review.decision === 'ACCEPTED' &&
            (review.target === null || !targetMatchesStructuredContent(plan, review.target)),
        )
      ) {
        return { kind: 'REVIEW_TARGET_INVALID' };
      }
    }

    const [updated] = await transaction
      .update(educationPlans)
      .set({
        status: 'FINALIZED',
        finalizedAt: input.finalizedAt,
        revision: sql`${educationPlans.revision} + 1`,
        updatedAt: input.finalizedAt,
      })
      .where(
        and(
          eq(educationPlans.id, input.educationPlanId),
          eq(educationPlans.schoolUnitId, input.schoolUnitId),
          eq(educationPlans.ownerMembershipId, input.ownerMembershipId),
          eq(educationPlans.status, 'DRAFT'),
          eq(educationPlans.revision, plan.revision),
        ),
      )
      .returning();

    if (updated === undefined) {
      return { kind: 'PLAN_CHANGED' };
    }

    return { kind: 'OK', value: updated };
  });
}
