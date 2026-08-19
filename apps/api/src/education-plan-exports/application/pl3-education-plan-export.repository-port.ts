import type {
  EducationPlanPedagogicalReviewTarget,
  EducationPlanStructuredContent,
} from '@teaching-plan-ai/contracts';

export interface Pl3EducationPlanExportScope {
  readonly educationPlanId: string;
  readonly schoolUnitId: string;
  readonly ownerMembershipId: string;
  readonly userId: string;
}

export interface Pl3EducationPlanExportReviewSuggestionSource {
  readonly candidate: unknown;
  readonly target: EducationPlanPedagogicalReviewTarget | null;

  readonly integrationSuggestion: string;
  readonly learningActivity: string;
  readonly studentDigitalAction: string;
  readonly productEvidence: string;
  readonly assessmentSuggestion: string;
  readonly rationale: string;

  readonly decision: 'PENDING' | 'ACCEPTED' | 'REJECTED';
}

export interface Pl3EducationPlanExportReviewSource {
  readonly planRevision: number;
  readonly status: 'SUGGESTIONS_GENERATED' | 'INSUFFICIENT_BASIS';
  readonly suggestions: readonly Pl3EducationPlanExportReviewSuggestionSource[];
}

export interface Pl3EducationPlanExportAiReviewSuggestionSource {
  readonly candidate: unknown;
  readonly target: EducationPlanPedagogicalReviewTarget | null;

  readonly integrationSuggestion: string;
  readonly learningActivity: string;
  readonly studentAction: string;
  readonly productEvidence: string;
  readonly assessmentSuggestion: string;
  readonly rationale: string;
  readonly safetyEthicsNote: string | null;

  readonly decision: 'PENDING' | 'ACCEPTED' | 'REJECTED';
}

export interface Pl3EducationPlanExportAiReviewSource {
  readonly planRevision: number;
  readonly status: 'SUGGESTIONS_GENERATED' | 'INSUFFICIENT_BASIS';
  readonly frameworkVersion: string;
  readonly suggestions: readonly Pl3EducationPlanExportAiReviewSuggestionSource[];
}

export interface Pl3EducationPlanExportSource {
  readonly schoolName: string;
  readonly teacherName: string;

  readonly plan: {
    readonly academicYear: string;
    readonly subjectName: string;
    readonly gradeLevel: number;
    readonly subjectGroupName?: string | null;
    readonly signingPlace?: string | null;
    readonly signingDate?: string | null;
    readonly status: 'DRAFT' | 'FINALIZED';
    readonly revision: number;
    readonly structuredContent: EducationPlanStructuredContent | null;
  };

  readonly digitalReview: Pl3EducationPlanExportReviewSource | null;
  readonly aiEducationReview: Pl3EducationPlanExportAiReviewSource | null;
}

export interface Pl3EducationPlanExportRepository {
  readSource(scope: Pl3EducationPlanExportScope): Promise<Pl3EducationPlanExportSource | null>;
}
