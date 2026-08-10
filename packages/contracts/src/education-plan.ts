export const educationPlanStatuses = ['DRAFT', 'FINALIZED'] as const;

export type EducationPlanStatus = (typeof educationPlanStatuses)[number];

export interface CreateEducationPlanRequest {
  readonly title: string;
  readonly academicYear: string;
  readonly subjectName: string;
  readonly gradeLevel: number;
}

export interface EducationPlan {
  readonly id: string;
  readonly title: string;
  readonly academicYear: string;
  readonly subjectName: string;
  readonly gradeLevel: number;
  readonly status: EducationPlanStatus;
  readonly revision: number;
  readonly createdAt: string;
  readonly updatedAt: string;
  readonly finalizedAt: string | null;
}
export interface EducationPlanDetail extends EducationPlan {
  readonly contentText: string | null;
}

export interface UpdateEducationPlanContentRequest {
  readonly contentText: string;
}
