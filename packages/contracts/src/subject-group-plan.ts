export const subjectGroupStatuses = ['ACTIVE', 'ARCHIVED'] as const;

export type SubjectGroupStatus = (typeof subjectGroupStatuses)[number];

export const subjectGroupMembershipStatuses = ['ACTIVE', 'ENDED'] as const;

export type SubjectGroupMembershipStatus = (typeof subjectGroupMembershipStatuses)[number];

export const subjectGroupPlanStatuses = ['DRAFT', 'FINALIZED'] as const;

export type SubjectGroupPlanStatus = (typeof subjectGroupPlanStatuses)[number];

export interface SubjectGroup {
  readonly id: string;
  readonly name: string;
  readonly status: SubjectGroupStatus;
  readonly revision: number;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface SubjectGroupMembership {
  readonly subjectGroupId: string;
  readonly schoolUnitMembershipId: string;
  readonly status: SubjectGroupMembershipStatus;
  readonly joinedAt: string;
  readonly endedAt: string | null;
}

export interface SubjectGroupPlan {
  readonly id: string;
  readonly subjectGroupId: string;
  readonly academicYear: string;
  readonly status: SubjectGroupPlanStatus;
  readonly revision: number;
  readonly createdAt: string;
  readonly updatedAt: string;
  readonly finalizedAt: string | null;
}

export interface SubjectGroupPlanSource {
  readonly educationPlanId: string;
  readonly sourceRevision: number;
  readonly sourceFinalizedAt: string;
}

export interface SubjectGroupPlanDetail extends SubjectGroupPlan {
  readonly sources: readonly SubjectGroupPlanSource[];
}

export interface SubjectGroupPlanWorkspaceContext {
  readonly subjectGroup: SubjectGroup;
  readonly academicYear: string;
  readonly plan: SubjectGroupPlan | null;
}

export interface CreateSubjectGroupPlanRequest {
  readonly subjectGroupId: string;
  readonly academicYear: string;
}

export interface AddSubjectGroupPlanSourceRequest {
  readonly educationPlanId: string;
}

export interface ResolveSubjectGroupPlanConflictRequest {
  readonly subjectName: string;
  readonly gradeLevel: number;
  readonly selectedEducationPlanId: string;
}

export interface SubjectGroupPlanConflictResolution {
  readonly subjectGroupPlanId: string;
  readonly subjectName: string;
  readonly gradeLevel: number;
  readonly selectedEducationPlanId: string;
  readonly selectedSourceRevision: number;
  readonly selectedSourceFinalizedAt: string;
  readonly resolvedAt: string;
  readonly revision: number;
}

export interface SubjectGroupPl3SourceCandidate {
  readonly educationPlanId: string;
  readonly title: string;
  readonly academicYear: string;
  readonly subjectName: string;
  readonly gradeLevel: number;
  readonly teacherName: string;
  readonly sourceRevision: number;
  readonly sourceFinalizedAt: string;
}
