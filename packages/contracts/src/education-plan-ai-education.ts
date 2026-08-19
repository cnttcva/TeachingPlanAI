import type {
  EducationPlanPedagogicalReviewDecision,
  EducationPlanPedagogicalReviewTarget,
} from './education-plan-pedagogical-review.js';

export const educationPlanPedagogicalIntegrationKinds = [
  'DIGITAL_COMPETENCY',
  'AI_EDUCATION',
] as const;

export type EducationPlanPedagogicalIntegrationKind =
  (typeof educationPlanPedagogicalIntegrationKinds)[number];

export const aiEducationComponentCodes = ['NLa', 'NLb', 'NLc', 'NLd'] as const;
export type AiEducationComponentCode = (typeof aiEducationComponentCodes)[number];

export const aiEducationRelationTypes = [
  'DIRECT_APPLICATION',
  'CRITICAL_EVALUATION',
  'RESPONSIBLE_USE',
  'DESIGN_APPLICATION',
] as const;
export type AiEducationRelationType = (typeof aiEducationRelationTypes)[number];

export const aiEducationMappingPriorities = ['PRIMARY', 'SECONDARY'] as const;
export type AiEducationMappingPriority = (typeof aiEducationMappingPriorities)[number];

export interface AiEducationRequirementReference {
  readonly frameworkVersion: '2422/2026';
  readonly gradeLevel: 6 | 7 | 8 | 9;
  readonly componentCode: AiEducationComponentCode;
  readonly componentName: string;
  readonly requirementCode: string;
  readonly requirementText: string;
  readonly requirementType: 'CORE' | 'EXTENDED';
  readonly sourceReference: string;
  readonly sourcePageFrom: number;
  readonly sourcePageTo: number;
}

export interface EducationPlanAiEducationCandidate {
  readonly kind: 'AI_EDUCATION';
  readonly frameworkVersion: '2422/2026';
  readonly requirementId: string;
  readonly requirementCode: string;
  readonly requirementText: string;
  readonly componentCode: AiEducationComponentCode;
  readonly componentName: string;
  readonly gradeLevel: 6 | 7 | 8 | 9;
  readonly sourceReference: string;
  readonly sourcePageFrom: number;
  readonly sourcePageTo: number;
  readonly basis: {
    readonly subjectRequirementRefs: readonly string[];
    readonly contentAnchors: readonly string[];
    readonly activityAnchors: readonly string[];
    readonly ruleIds: readonly string[];
  };
}

export interface EducationPlanAiEducationOpportunity {
  readonly mappingRuleId: string;
  readonly relationType: AiEducationRelationType;
  readonly priority: AiEducationMappingPriority;
  readonly target: EducationPlanPedagogicalReviewTarget;
  readonly subjectRequirementRef: string;
  readonly subjectRequirementText: string;
  readonly aiRequirement: AiEducationRequirementReference;
  readonly requiresContextConfirmation: true;
  readonly activityPattern: string;
  readonly evidencePattern: string;
}

export type EducationPlanAiEducationOpportunityResult =
  | {
      readonly status: 'CANDIDATES_FOUND';
      readonly frameworkVersion: '2422/2026';
      readonly planRevision: number;
      readonly opportunities: readonly EducationPlanAiEducationOpportunity[];
    }
  | {
      readonly status: 'NO_RELEVANT_OPPORTUNITY';
      readonly frameworkVersion: '2422/2026';
      readonly planRevision: number;
      readonly opportunities: readonly [];
    }
  | {
      readonly status: 'INSUFFICIENT_BASIS';
      readonly frameworkVersion: '2422/2026';
      readonly planRevision: number;
      readonly opportunities: readonly [];
      readonly reason:
        | 'STRUCTURED_CONTENT_REQUIRED'
        | 'CONDITIONS_REQUIRED'
        | 'SUBJECT_GRADE_UNSUPPORTED';
    };

export interface ConfirmEducationPlanAiEducationOpportunity {
  readonly mappingRuleId: string;
  readonly target: EducationPlanPedagogicalReviewTarget;
}

export interface GenerateEducationPlanAiEducationSuggestionsRequest {
  readonly confirmedOpportunities: readonly ConfirmEducationPlanAiEducationOpportunity[];
}

export interface EducationPlanAiEducationSuggestion {
  readonly candidate: EducationPlanAiEducationCandidate;
  readonly target: EducationPlanPedagogicalReviewTarget | null;
  readonly integrationSuggestion: string;
  readonly learningActivity: string;
  readonly studentAction: string;
  readonly productEvidence: string;
  readonly assessmentSuggestion: string;
  readonly rationale: string;
  readonly safetyEthicsNote: string;
}

export interface EducationPlanAiEducationSuggestionReview
  extends EducationPlanAiEducationSuggestion {
  readonly id: string;
  readonly decision: EducationPlanPedagogicalReviewDecision;
  readonly revision: number;
  readonly decidedAt: string | null;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface EducationPlanAiEducationReviewRun {
  readonly id: string;
  readonly integrationKind: 'AI_EDUCATION';
  readonly planRevision: number;
  readonly status: 'SUGGESTIONS_GENERATED';
  readonly frameworkVersion: '2422/2026';
  readonly mappingRules: readonly string[];
  readonly createdAt: string;
  readonly suggestions: readonly EducationPlanAiEducationSuggestionReview[];
}

export interface EditEducationPlanAiEducationSuggestionReviewRequest {
  readonly action: 'EDIT';
  readonly integrationSuggestion: string;
  readonly learningActivity: string;
  readonly studentAction: string;
  readonly productEvidence: string;
  readonly assessmentSuggestion: string;
  readonly rationale: string;
  readonly safetyEthicsNote: string;
}

export interface AcceptEducationPlanAiEducationSuggestionReviewRequest {
  readonly action: 'ACCEPT';
}

export interface RejectEducationPlanAiEducationSuggestionReviewRequest {
  readonly action: 'REJECT';
}

export type UpdateEducationPlanAiEducationSuggestionReviewRequest =
  | EditEducationPlanAiEducationSuggestionReviewRequest
  | AcceptEducationPlanAiEducationSuggestionReviewRequest
  | RejectEducationPlanAiEducationSuggestionReviewRequest;
