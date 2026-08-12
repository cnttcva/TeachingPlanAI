import type {
  SubjectGroupPlan,
  SubjectGroupPlanDetail,
  SubjectGroupPlanSource,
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

export interface SubjectGroupPlanRepository {
  createDraft(input: CreateSubjectGroupPlanRecord): Promise<CreateSubjectGroupPlanRepositoryResult>;

  addSource(
    input: AddSubjectGroupPlanSourceRecord,
  ): Promise<AddSubjectGroupPlanSourceRepositoryResult>;

  readDetail(input: ReadSubjectGroupPlanDetailRecord): Promise<SubjectGroupPlanDetail | null>;
}
