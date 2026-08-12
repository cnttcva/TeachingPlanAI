import type { SubjectGroupPl3SourceCandidate } from '@teaching-plan-ai/contracts';

export interface SubjectGroupPlanSourceScope {
  readonly schoolUnitId: string;
  readonly actorMembershipId: string;
  readonly subjectGroupId: string;
  readonly academicYear: string;
}

export interface SubjectGroupPlanSourceRepository {
  listFinalizedCandidates(
    scope: SubjectGroupPlanSourceScope,
  ): Promise<readonly SubjectGroupPl3SourceCandidate[] | null>;
}
