import type { SubjectGroupPlanStructuredContent } from '@teaching-plan-ai/contracts';

export interface Pl1SubjectGroupPlanExportScope {
  readonly subjectGroupPlanId: string;
  readonly schoolUnitId: string;
  readonly actorMembershipId: string;
  readonly userId: string;
}

export interface Pl1SubjectGroupPlanExportSource {
  readonly schoolName: string;
  readonly subjectGroupName: string;
  readonly actorRoleCodes: readonly string[];
  readonly plan: {
    readonly academicYear: string;
    readonly status: 'DRAFT' | 'FINALIZED';
    readonly revision: number;
    readonly finalizedAt: string | null;
    readonly structuredContent: SubjectGroupPlanStructuredContent | null;
  };
}

export interface Pl1SubjectGroupPlanExportRepository {
  readSource(
    scope: Pl1SubjectGroupPlanExportScope,
  ): Promise<Pl1SubjectGroupPlanExportSource | null>;
}
