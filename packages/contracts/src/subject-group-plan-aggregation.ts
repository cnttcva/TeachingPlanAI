import type { EducationPlanStructuredContent } from './education-plan-structured-content.js';
import type {
  SubjectGroupPlanConflictResolution,
  SubjectGroupPlanStatus,
} from './subject-group-plan.js';

export const subjectGroupPlanAggregationGroupStatuses = [
  'SINGLE',
  'IDENTICAL',
  'CONFLICT',
] as const;

export type SubjectGroupPlanAggregationGroupStatus =
  (typeof subjectGroupPlanAggregationGroupStatuses)[number];

export const subjectGroupPlanAggregationStatuses = ['EMPTY', 'READY', 'CONFLICT'] as const;

export type SubjectGroupPlanAggregationStatus =
  (typeof subjectGroupPlanAggregationStatuses)[number];

export interface SubjectGroupPlanAggregationSource {
  readonly educationPlanId: string;
  readonly title: string;
  readonly subjectName: string;
  readonly gradeLevel: number;
  readonly sourceRevision: number;
  readonly sourceFinalizedAt: string;
  readonly structuredContent: EducationPlanStructuredContent;
}

export interface SubjectGroupPlanAggregationGroup {
  readonly subjectName: string;
  readonly gradeLevel: number;
  readonly status: SubjectGroupPlanAggregationGroupStatus;
  readonly sources: readonly SubjectGroupPlanAggregationSource[];
  readonly canonicalContent: EducationPlanStructuredContent | null;
  readonly resolution?: SubjectGroupPlanConflictResolution;
}

export interface SubjectGroupPlanAggregationPreview {
  readonly subjectGroupPlanId: string;
  readonly academicYear: string;
  readonly planStatus: SubjectGroupPlanStatus;
  readonly status: SubjectGroupPlanAggregationStatus;
  readonly groups: readonly SubjectGroupPlanAggregationGroup[];
}
