import type {
  EducationPlanConditions,
  EducationPlanDetail,
  EducationPlanPedagogicalReviewRun,
  EducationPlanPedagogicalSuggestionResult,
  EducationPlanPedagogicalSuggestionTarget,
  UpdateEducationPlanPedagogicalSuggestionReviewRequest,
} from '@teaching-plan-ai/contracts';

export interface EducationPlanPedagogicalReviewScope {
  readonly educationPlanId: string;
  readonly schoolUnitId: string;
  readonly ownerMembershipId: string;
}

export interface EducationPlanPedagogicalReviewGenerationContext {
  readonly planRevision: number;
  readonly subjectName: string;
  readonly gradeLevel: number;
  readonly contentText: string;
  readonly conditions: EducationPlanConditions;
  readonly distributionTargets: readonly EducationPlanPedagogicalSuggestionTarget[];
}

export type ReadEducationPlanPedagogicalReviewGenerationContextResult =
  | {
      readonly kind: 'OK';
      readonly value: EducationPlanPedagogicalReviewGenerationContext;
    }
  | {
      readonly kind: 'PLAN_NOT_FOUND' | 'PLAN_FINALIZED' | 'INPUT_INCOMPLETE';
    };

export interface PersistEducationPlanPedagogicalReviewInput {
  readonly scope: EducationPlanPedagogicalReviewScope;
  readonly expectedPlan: EducationPlanPedagogicalReviewGenerationContext;
  readonly result: EducationPlanPedagogicalSuggestionResult;
  readonly createdAt: Date;
}

export type EducationPlanPedagogicalReviewRepositoryRunResult =
  | {
      readonly kind: 'OK';
      readonly value: EducationPlanPedagogicalReviewRun;
    }
  | {
      readonly kind:
        | 'PLAN_NOT_FOUND'
        | 'PLAN_FINALIZED'
        | 'PLAN_CHANGED'
        | 'REVIEW_NOT_FOUND'
        | 'REVIEW_STALE'
        | 'REVIEW_TARGET_INVALID'
        | 'REVIEW_PROVENANCE_INVALID'
        | 'ASSIGNMENT_CONFLICT';
    };

export type EducationPlanPedagogicalReviewRepositoryFinalizeResult =
  | {
      readonly kind: 'OK';
      readonly value: EducationPlanDetail;
    }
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

export interface EducationPlanPedagogicalReviewRepository {
  readGenerationContext(
    scope: EducationPlanPedagogicalReviewScope,
  ): Promise<ReadEducationPlanPedagogicalReviewGenerationContextResult>;

  persistGeneratedRun(
    input: PersistEducationPlanPedagogicalReviewInput,
  ): Promise<EducationPlanPedagogicalReviewRepositoryRunResult>;

  readLatest(
    scope: EducationPlanPedagogicalReviewScope,
  ): Promise<EducationPlanPedagogicalReviewRepositoryRunResult>;

  updateReview(
    scope: EducationPlanPedagogicalReviewScope,
    reviewId: string,
    request: UpdateEducationPlanPedagogicalSuggestionReviewRequest,
    now: Date,
  ): Promise<EducationPlanPedagogicalReviewRepositoryRunResult>;

  finalize(
    scope: EducationPlanPedagogicalReviewScope,
    now: Date,
  ): Promise<EducationPlanPedagogicalReviewRepositoryFinalizeResult>;
}
