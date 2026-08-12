import type {
  SubjectGroupPlanAggregationSource,
  SubjectGroupPlanConflictResolution,
  SubjectGroupPlanStatus,
} from '@teaching-plan-ai/contracts';

export interface ReadSubjectGroupPlanAggregationRecord {
  readonly schoolUnitId: string;
  readonly actorMembershipId: string;
  readonly subjectGroupPlanId: string;
}

export type SubjectGroupPlanAggregationRepositoryResult =
  | {
      readonly status: 'OK';
      readonly subjectGroupPlanId: string;
      readonly academicYear: string;
      readonly planStatus: SubjectGroupPlanStatus;
      readonly sources: readonly SubjectGroupPlanAggregationSource[];
      readonly resolutions?: readonly SubjectGroupPlanConflictResolution[];
    }
  | {
      readonly status: 'FORBIDDEN';
    }
  | {
      readonly status: 'SOURCE_SNAPSHOT_MISMATCH';
      readonly educationPlanId: string;
    };

export interface SubjectGroupPlanAggregationRepository {
  read(
    input: ReadSubjectGroupPlanAggregationRecord,
  ): Promise<SubjectGroupPlanAggregationRepositoryResult>;
}
