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
import { insertAiAcceptedEducationPlanDigitalCompetencyAssignment } from '../planning/education-plan-digital-competency-assignment.js';
import type { readEducationPlanById } from '../planning/read-education-plan.js';

type Database = Parameters<typeof readEducationPlanById>[0];

type UnknownRecord = Record<string, unknown>;

export const persistedDigitalCompetencyReviewProvenanceKey = '__tpaiDigitalCompetencyProvenance';
export const persistedDigitalCompetencyReviewProvenanceVersion =
  'DIGITAL_COMPETENCY_OPPORTUNITY_V1';

export interface PersistedDigitalCompetencyReviewProvenance {
  readonly digitalCompetencyComponentId: string;
  readonly subjectRequirementRefs: readonly string[];
}

export type DecodedPersistedDigitalCompetencyReviewCandidate =
  | {
      readonly kind: 'OK';
      readonly candidate: unknown;
      readonly provenance: PersistedDigitalCompetencyReviewProvenance;
    }
  | {
      readonly kind: 'NONE' | 'INVALID';
      readonly candidate: unknown;
    };

const persistedUuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function isUnknownRecord(value: unknown): value is UnknownRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function hasExactRecordKeys(record: UnknownRecord, expectedKeys: readonly string[]): boolean {
  const actualKeys = Object.keys(record).sort();
  const expected = [...expectedKeys].sort();

  return (
    actualKeys.length === expected.length &&
    actualKeys.every((key, index) => key === expected[index])
  );
}

function hasCanonicalRequirementRefs(values: unknown): values is readonly string[] {
  if (!Array.isArray(values) || values.length === 0) {
    return false;
  }

  const seen = new Set<string>();

  for (const value of values) {
    if (
      typeof value !== 'string' ||
      value.length === 0 ||
      value !== value.trim() ||
      seen.has(value)
    ) {
      return false;
    }

    seen.add(value);
  }

  return true;
}

export function encodePersistedDigitalCompetencyReviewCandidate(
  candidate: Record<string, unknown>,
  provenance: PersistedDigitalCompetencyReviewProvenance,
): Record<string, unknown> {
  if (
    !persistedUuidPattern.test(provenance.digitalCompetencyComponentId) ||
    !hasCanonicalRequirementRefs(provenance.subjectRequirementRefs)
  ) {
    throw new Error('Digital Competency review provenance is invalid.');
  }

  return {
    ...candidate,
    [persistedDigitalCompetencyReviewProvenanceKey]: {
      version: persistedDigitalCompetencyReviewProvenanceVersion,
      digitalCompetencyComponentId: provenance.digitalCompetencyComponentId,
      subjectRequirementRefs: [...provenance.subjectRequirementRefs],
    },
  };
}

export function decodePersistedDigitalCompetencyReviewCandidate(
  value: unknown,
): DecodedPersistedDigitalCompetencyReviewCandidate {
  if (!isUnknownRecord(value)) {
    return {
      kind: 'NONE',
      candidate: value,
    };
  }

  const candidate = { ...value };
  const rawProvenance = candidate[persistedDigitalCompetencyReviewProvenanceKey];
  delete candidate[persistedDigitalCompetencyReviewProvenanceKey];

  if (rawProvenance === undefined) {
    return {
      kind: 'NONE',
      candidate,
    };
  }

  if (
    !isUnknownRecord(rawProvenance) ||
    !hasExactRecordKeys(rawProvenance, [
      'version',
      'digitalCompetencyComponentId',
      'subjectRequirementRefs',
    ]) ||
    rawProvenance['version'] !== persistedDigitalCompetencyReviewProvenanceVersion ||
    typeof rawProvenance['digitalCompetencyComponentId'] !== 'string' ||
    !persistedUuidPattern.test(rawProvenance['digitalCompetencyComponentId']) ||
    !hasCanonicalRequirementRefs(rawProvenance['subjectRequirementRefs'])
  ) {
    return {
      kind: 'INVALID',
      candidate,
    };
  }

  return {
    kind: 'OK',
    candidate,
    provenance: {
      digitalCompetencyComponentId: rawProvenance['digitalCompetencyComponentId'],
      subjectRequirementRefs: [...rawProvenance['subjectRequirementRefs']],
    },
  };
}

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
      readonly kind: 'PLAN_NOT_FOUND' | 'PLAN_FINALIZED' | 'PLAN_CHANGED' | 'REVIEW_TARGET_INVALID';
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
        | 'REVIEW_TARGET_INVALID'
        | 'REVIEW_PROVENANCE_INVALID'
        | 'ASSIGNMENT_CONFLICT';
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

function reviewTargetsEqual(
  left: EducationPlanPedagogicalReviewTargetRecord,
  right: EducationPlanPedagogicalReviewTargetRecord,
): boolean {
  return (
    left.kind === right.kind &&
    left.distributionIndex === right.distributionIndex &&
    left.lessonNameSnapshot === right.lessonNameSnapshot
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
      .limit(1)
      .for('update');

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
      .limit(1)
      .for('update');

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
      .limit(1)
      .for('update');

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
        candidate: educationPlanPedagogicalSuggestionReviews.candidate,
        decision: educationPlanPedagogicalSuggestionReviews.decision,
        revision: educationPlanPedagogicalSuggestionReviews.revision,
      })
      .from(educationPlanPedagogicalSuggestionReviews)
      .where(
        and(
          eq(educationPlanPedagogicalSuggestionReviews.id, input.reviewId),
          eq(educationPlanPedagogicalSuggestionReviews.reviewRunId, run.id),
          eq(educationPlanPedagogicalSuggestionReviews.educationPlanId, input.educationPlanId),
        ),
      )
      .limit(1)
      .for('update');

    if (review === undefined) {
      return { kind: 'REVIEW_NOT_FOUND' };
    }

    if (input.integrationKind === 'DIGITAL_COMPETENCY' && review.decision !== 'PENDING') {
      return { kind: 'REVIEW_STALE' };
    }

    if (input.target !== null && !targetMatchesStructuredContent(plan, input.target)) {
      return { kind: 'REVIEW_TARGET_INVALID' };
    }

    if (input.integrationKind === 'DIGITAL_COMPETENCY') {
      const decoded = decodePersistedDigitalCompetencyReviewCandidate(review.candidate);

      if (decoded.kind !== 'OK') {
        return { kind: 'REVIEW_PROVENANCE_INVALID' };
      }

      if (
        review.target === null ||
        input.target === null ||
        !reviewTargetsEqual(review.target, input.target)
      ) {
        return { kind: 'REVIEW_TARGET_INVALID' };
      }
    }

    const [updated] = await transaction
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
      .where(
        and(
          eq(educationPlanPedagogicalSuggestionReviews.id, input.reviewId),
          eq(educationPlanPedagogicalSuggestionReviews.revision, review.revision),
        ),
      )
      .returning({ id: educationPlanPedagogicalSuggestionReviews.id });

    if (updated === undefined) {
      return { kind: 'REVIEW_STALE' };
    }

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
      .limit(1)
      .for('update');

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
      .limit(1)
      .for('update');

    if (run === undefined) {
      return { kind: 'REVIEW_NOT_FOUND' };
    }

    if (run.planRevision !== plan.revision) {
      return { kind: 'REVIEW_STALE' };
    }

    const [review] = await transaction
      .select()
      .from(educationPlanPedagogicalSuggestionReviews)
      .where(
        and(
          eq(educationPlanPedagogicalSuggestionReviews.id, input.reviewId),
          eq(educationPlanPedagogicalSuggestionReviews.reviewRunId, run.id),
          eq(educationPlanPedagogicalSuggestionReviews.educationPlanId, input.educationPlanId),
        ),
      )
      .limit(1)
      .for('update');

    if (review === undefined) {
      return { kind: 'REVIEW_NOT_FOUND' };
    }

    const isDigitalCompetency = input.integrationKind === 'DIGITAL_COMPETENCY';

    if (isDigitalCompetency && review.decision !== 'PENDING') {
      return { kind: 'REVIEW_STALE' };
    }

    if (
      input.decision === 'ACCEPTED' &&
      (input.target === null || !targetMatchesStructuredContent(plan, input.target))
    ) {
      return { kind: 'REVIEW_TARGET_INVALID' };
    }

    if (isDigitalCompetency && input.decision === 'ACCEPTED') {
      if (
        input.target === null ||
        review.target === null ||
        !reviewTargetsEqual(review.target, input.target)
      ) {
        return { kind: 'REVIEW_TARGET_INVALID' };
      }

      const decoded = decodePersistedDigitalCompetencyReviewCandidate(review.candidate);

      if (decoded.kind !== 'OK' || run.gradeBand === null || run.proficiencyLevel === null) {
        return { kind: 'REVIEW_PROVENANCE_INVALID' };
      }

      const assignmentResult = await insertAiAcceptedEducationPlanDigitalCompetencyAssignment(
        transaction,
        {
          schoolUnitId: input.schoolUnitId,
          educationPlanId: input.educationPlanId,
          planRevision: plan.revision,
          gradeLevel: plan.gradeLevel,
          target: input.target,
          digitalCompetencyComponentId: decoded.provenance.digitalCompetencyComponentId,
          frameworkVersion: run.frameworkVersion,
          gradeBand: run.gradeBand,
          proficiencyLevel: run.proficiencyLevel,
          subjectRequirementRefs: decoded.provenance.subjectRequirementRefs,
          sourceReviewId: review.id,
          sourceReviewRevision: review.revision + 1,
          integrationSuggestion: review.integrationSuggestion,
          learningActivity: review.learningActivity,
          studentDigitalAction: review.studentDigitalAction,
          productEvidence: review.productEvidence,
          assessmentSuggestion: review.assessmentSuggestion,
          rationale: review.rationale,
          safetyEthicsNote: review.safetyEthicsNote,
          actorMembershipId: input.ownerMembershipId,
          now: input.decidedAt,
        },
      );

      if (
        assignmentResult.kind === 'COMPONENT_INVALID' ||
        assignmentResult.kind === 'PROVENANCE_INVALID'
      ) {
        return { kind: 'REVIEW_PROVENANCE_INVALID' };
      }

      if (assignmentResult.kind === 'CONFLICT') {
        return { kind: 'ASSIGNMENT_CONFLICT' };
      }
    }

    const updatePredicate = isDigitalCompetency
      ? and(
          eq(educationPlanPedagogicalSuggestionReviews.id, input.reviewId),
          eq(educationPlanPedagogicalSuggestionReviews.decision, 'PENDING'),
          eq(educationPlanPedagogicalSuggestionReviews.revision, review.revision),
        )
      : and(
          eq(educationPlanPedagogicalSuggestionReviews.id, input.reviewId),
          eq(educationPlanPedagogicalSuggestionReviews.revision, review.revision),
        );

    const [updated] = await transaction
      .update(educationPlanPedagogicalSuggestionReviews)
      .set({
        target: input.decision === 'ACCEPTED' ? input.target : null,
        decision: input.decision,
        decidedAt: input.decidedAt,
        revision: sql`${educationPlanPedagogicalSuggestionReviews.revision} + 1`,
        updatedAt: input.decidedAt,
      })
      .where(updatePredicate)
      .returning({ id: educationPlanPedagogicalSuggestionReviews.id });

    if (updated === undefined) {
      if (isDigitalCompetency && input.decision === 'ACCEPTED') {
        throw new Error(
          'Atomic Digital Competency ACCEPT failed after assignment insertion; transaction must roll back.',
        );
      }

      return { kind: 'REVIEW_STALE' };
    }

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
      .limit(1)
      .for('update');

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
