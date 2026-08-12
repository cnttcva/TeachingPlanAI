import type {
  SubjectGroupPlanWorkspaceContext,
  SubjectGroupPl3SourceCandidate,
} from '@teaching-plan-ai/contracts';

export interface SubjectGroupPlanSourceScope {
  readonly schoolUnitId: string;
  readonly actorMembershipId: string;
  readonly subjectGroupId: string;
  readonly academicYear: string;
}

export interface SubjectGroupPlanWorkspaceContextScope {
  readonly schoolUnitId: string;
  readonly actorMembershipId: string;
  readonly academicYear: string;
}

export interface SubjectGroupPlanSourceRepository {
  listFinalizedCandidates(
    scope: SubjectGroupPlanSourceScope,
  ): Promise<readonly SubjectGroupPl3SourceCandidate[] | null>;

  readWorkspaceContext(
    scope: SubjectGroupPlanWorkspaceContextScope,
  ): Promise<SubjectGroupPlanWorkspaceContext | null>;
}
