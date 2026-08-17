import type {
  SubjectGroupPlan,
  SubjectGroupPlanDetail,
  SubjectGroupPlanSource,
  SubjectGroupPlanStructuredContent,
  SubjectGroupPlanStructuredContentSnapshot,
} from '@teaching-plan-ai/contracts';

export interface CreateSubjectGroupPlanRecord {
  readonly schoolUnitId: string;
  readonly actorMembershipId: string;
  readonly subjectGroupId: string;
  readonly academicYear: string;
}

export type CreateSubjectGroupPlanRepositoryResult =
  | {
      readonly status: 'CREATED';
      readonly plan: SubjectGroupPlan;
    }
  | {
      readonly status: 'FORBIDDEN';
    }
  | {
      readonly status: 'ALREADY_EXISTS';
    };

export interface AddSubjectGroupPlanSourceRecord {
  readonly schoolUnitId: string;
  readonly actorMembershipId: string;
  readonly subjectGroupPlanId: string;
  readonly educationPlanId: string;
}

export type AddSubjectGroupPlanSourceRepositoryResult =
  | {
      readonly status: 'ADDED';
      readonly source: SubjectGroupPlanSource;
    }
  | {
      readonly status: 'FORBIDDEN';
    }
  | {
      readonly status: 'PLAN_NOT_DRAFT';
    }
  | {
      readonly status: 'SOURCE_NOT_ELIGIBLE';
    }
  | {
      readonly status: 'ALREADY_ADDED';
    };

export interface ReadSubjectGroupPlanDetailRecord {
  readonly schoolUnitId: string;
  readonly actorMembershipId: string;
  readonly subjectGroupPlanId: string;
}

export type ReadSubjectGroupPlanStructuredContentRecord =
  ReadSubjectGroupPlanDetailRecord;

export interface UpdateSubjectGroupPlanStructuredContentRecord {
  readonly schoolUnitId: string;
  readonly actorMembershipId: string;
  readonly subjectGroupPlanId: string;
  readonly structuredContent: SubjectGroupPlanStructuredContent;
  readonly updatedAt: Date;
}

export type UpdateSubjectGroupPlanStructuredContentRepositoryResult =
  | {
      readonly status: 'UPDATED';
      readonly snapshot: SubjectGroupPlanStructuredContentSnapshot;
    }
  | {
      readonly status: 'FORBIDDEN';
    }
  | {
      readonly status: 'PLAN_NOT_DRAFT';
    };

export interface FinalizeSubjectGroupPlanRecord {
  readonly schoolUnitId: string;
  readonly actorMembershipId: string;
  readonly subjectGroupPlanId: string;
  readonly finalizedAt: Date;
}

export type FinalizeSubjectGroupPlanRepositoryResult =
  | {
      readonly status: 'FINALIZED';
      readonly plan: SubjectGroupPlan;
    }
  | {
      readonly status: 'FORBIDDEN';
    }
  | {
      readonly status: 'PLAN_NOT_DRAFT';
    }
  | {
      readonly status: 'PLAN_INCOMPLETE';
    }
  | {
      readonly status: 'PLAN_CHANGED';
    };
export interface SubjectGroupPlanRepository {
  createDraft(input: CreateSubjectGroupPlanRecord): Promise<CreateSubjectGroupPlanRepositoryResult>;

  addSource(
    input: AddSubjectGroupPlanSourceRecord,
  ): Promise<AddSubjectGroupPlanSourceRepositoryResult>;

  readDetail(input: ReadSubjectGroupPlanDetailRecord): Promise<SubjectGroupPlanDetail | null>;

  readStructuredContent(
    input: ReadSubjectGroupPlanStructuredContentRecord,
  ): Promise<SubjectGroupPlanStructuredContentSnapshot | null>;

  updateStructuredContent(
    input: UpdateSubjectGroupPlanStructuredContentRecord,
  ): Promise<UpdateSubjectGroupPlanStructuredContentRepositoryResult>;

  finalize(
    input: FinalizeSubjectGroupPlanRecord,
  ): Promise<FinalizeSubjectGroupPlanRepositoryResult>;
}
