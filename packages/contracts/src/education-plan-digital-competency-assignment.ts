import type {
  EducationPlanDigitalCompetencyGradeBand,
  EducationPlanDigitalCompetencyProficiencyLevel,
} from './education-plan-digital-competency.js';

export const educationPlanDigitalCompetencyAssignmentOrigins = [
  'AI_ACCEPTED',
  'TEACHER_MANUAL',
] as const;

export type EducationPlanDigitalCompetencyAssignmentOrigin =
  (typeof educationPlanDigitalCompetencyAssignmentOrigins)[number];

export const educationPlanDigitalCompetencyAssignmentStates = ['ACTIVE', 'REMOVED'] as const;

export type EducationPlanDigitalCompetencyAssignmentState =
  (typeof educationPlanDigitalCompetencyAssignmentStates)[number];

export interface EducationPlanDigitalCompetencyAssignmentTarget {
  readonly kind: 'PL3_DISTRIBUTION';
  readonly distributionIndex: number;
  readonly lessonNameSnapshot: string;
}

export interface EducationPlanDigitalCompetencyAssignmentEditableContent {
  readonly integrationSuggestion: string;
  readonly learningActivity: string;
  readonly studentDigitalAction: string;
  readonly productEvidence: string;
  readonly assessmentSuggestion: string;
  readonly rationale: string;
  readonly safetyEthicsNote: string | null;
}

export interface CreateEducationPlanDigitalCompetencyAssignmentRequest extends EducationPlanDigitalCompetencyAssignmentEditableContent {
  readonly target: EducationPlanDigitalCompetencyAssignmentTarget;
  readonly digitalCompetencyComponentId: string;
}

export interface UpdateEducationPlanDigitalCompetencyAssignmentRequest extends EducationPlanDigitalCompetencyAssignmentEditableContent {
  readonly expectedRevision: number;
}

export interface RemoveEducationPlanDigitalCompetencyAssignmentRequest {
  readonly expectedRevision: number;
}

export interface EducationPlanDigitalCompetencyAssignmentOption {
  readonly digitalCompetencyComponentId: string;
  readonly componentCode: string;
  readonly componentName: string;
}

export interface EducationPlanDigitalCompetencyAssignmentOptionList {
  readonly educationPlanId: string;
  readonly planRevision: number;
  readonly frameworkVersion: string;
  readonly gradeBand: EducationPlanDigitalCompetencyGradeBand;
  readonly proficiencyLevel: EducationPlanDigitalCompetencyProficiencyLevel;
  readonly options: readonly EducationPlanDigitalCompetencyAssignmentOption[];
}

export interface EducationPlanDigitalCompetencyAssignment {
  readonly id: string;
  readonly educationPlanId: string;
  readonly planRevision: number;
  readonly target: EducationPlanDigitalCompetencyAssignmentTarget;

  readonly digitalCompetencyComponentId: string;
  readonly frameworkVersion: string;
  readonly gradeBand: EducationPlanDigitalCompetencyGradeBand;
  readonly proficiencyLevel: EducationPlanDigitalCompetencyProficiencyLevel;
  readonly componentCode: string;
  readonly componentName: string;

  readonly origin: EducationPlanDigitalCompetencyAssignmentOrigin;
  readonly state: EducationPlanDigitalCompetencyAssignmentState;
  readonly subjectRequirementRefs: readonly string[];

  readonly sourceReviewId: string | null;
  readonly sourceReviewRevision: number | null;

  readonly integrationSuggestion: string;
  readonly learningActivity: string;
  readonly studentDigitalAction: string;
  readonly productEvidence: string;
  readonly assessmentSuggestion: string;
  readonly rationale: string;
  readonly safetyEthicsNote: string | null;

  readonly revision: number;
  readonly createdAt: string;
  readonly updatedAt: string;
  readonly removedAt: string | null;
}

export interface EducationPlanDigitalCompetencyAssignmentList {
  readonly educationPlanId: string;

  /** Current technical revision of the Education Plan record. */
  readonly planRevision: number;

  /**
   * Revision whose lesson/content decisions the assignments belong to.
   *
   * A DRAFT uses its current revision. FINALIZE increments the Education Plan
   * revision after decisions are locked, so a FINALIZED plan reads assignments
   * from the immediately preceding revision.
   */
  readonly assignmentPlanRevision: number;

  readonly assignments: readonly EducationPlanDigitalCompetencyAssignment[];
}
