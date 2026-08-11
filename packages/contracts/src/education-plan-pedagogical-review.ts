import type {
  EducationPlanPedagogicalSuggestion,
  EducationPlanPedagogicalSuggestionStatus,
} from './education-plan-pedagogical-suggestion.js';

export const educationPlanPedagogicalReviewDecisions = ['PENDING', 'ACCEPTED', 'REJECTED'] as const;

export type EducationPlanPedagogicalReviewDecision =
  (typeof educationPlanPedagogicalReviewDecisions)[number];

export interface EducationPlanPedagogicalReviewDistributionTarget {
  readonly kind: 'PL3_DISTRIBUTION';
  readonly distributionIndex: number;
  readonly lessonNameSnapshot: string;
}

export type EducationPlanPedagogicalReviewTarget = EducationPlanPedagogicalReviewDistributionTarget;

export interface EducationPlanPedagogicalSuggestionReview extends EducationPlanPedagogicalSuggestion {
  readonly id: string;
  readonly target: EducationPlanPedagogicalReviewTarget | null;
  readonly decision: EducationPlanPedagogicalReviewDecision;
  readonly revision: number;
  readonly decidedAt: string | null;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface EducationPlanPedagogicalReviewRun {
  readonly id: string;
  readonly planRevision: number;
  readonly status: EducationPlanPedagogicalSuggestionStatus;
  readonly frameworkVersion: '1.0';
  readonly gradeBand: '6-7' | '8-9';
  readonly proficiencyLevel: 'TC1' | 'TC2';
  readonly mappingRules: readonly string[];
  readonly createdAt: string;
  readonly suggestions: readonly EducationPlanPedagogicalSuggestionReview[];
}

export interface EditEducationPlanPedagogicalSuggestionReviewRequest {
  readonly action: 'EDIT';
  readonly integrationSuggestion: string;
  readonly learningActivity: string;
  readonly studentDigitalAction: string;
  readonly productEvidence: string;
  readonly assessmentSuggestion: string;
  readonly rationale: string;
}

export interface AcceptEducationPlanPedagogicalSuggestionReviewRequest {
  readonly action: 'ACCEPT';
  readonly target: EducationPlanPedagogicalReviewTarget;
}

export interface RejectEducationPlanPedagogicalSuggestionReviewRequest {
  readonly action: 'REJECT';
}

export type UpdateEducationPlanPedagogicalSuggestionReviewRequest =
  | EditEducationPlanPedagogicalSuggestionReviewRequest
  | AcceptEducationPlanPedagogicalSuggestionReviewRequest
  | RejectEducationPlanPedagogicalSuggestionReviewRequest;
