import type { SubjectGroupPl1Document } from '@teaching-plan-ai/contracts';

export interface Pl1SubjectGroupPlanDocument {
  readonly schoolName: string;
  readonly subjectGroupName: string;
  readonly academicYear: string;
  readonly documents: readonly SubjectGroupPl1Document[];
}
