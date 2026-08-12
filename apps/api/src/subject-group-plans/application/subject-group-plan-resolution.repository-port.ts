import type { SubjectGroupPlanConflictResolution } from '@teaching-plan-ai/contracts';

export interface ResolveSubjectGroupPlanConflictRecord {
  readonly schoolUnitId: string;
  readonly actorMembershipId: string;
  readonly subjectGroupPlanId: string;
  readonly subjectName: string;
  readonly gradeLevel: number;
  readonly selectedEducationPlanId: string;
}

export type SubjectGroupPlanResolutionRepositoryResult =
  | {
      readonly status: 'RESOLVED';
      readonly resolution: SubjectGroupPlanConflictResolution;
    }
  | {
      readonly status: 'FORBIDDEN';
    }
  | {
      readonly status: 'PLAN_NOT_DRAFT';
    }
  | {
      readonly status: 'GROUP_NOT_CONFLICT';
    }
  | {
      readonly status: 'SELECTED_SOURCE_NOT_IN_GROUP';
    }
  | {
      readonly status: 'SOURCE_SNAPSHOT_MISMATCH';
      readonly educationPlanId: string;
    };

export interface SubjectGroupPlanResolutionRepository {
  resolve(
    input: ResolveSubjectGroupPlanConflictRecord,
  ): Promise<SubjectGroupPlanResolutionRepositoryResult>;
}
