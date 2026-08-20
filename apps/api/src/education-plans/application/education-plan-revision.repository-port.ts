import type {
  EducationPlanRevisionDecisionResult,
  EducationPlanRevisionPendingItem,
  EducationPlanRevisionRequest,
} from '@teaching-plan-ai/contracts';

export interface CreateEducationPlanRevisionRecord {
  readonly schoolUnitId: string;
  readonly requesterMembershipId: string;
  readonly sourceEducationPlanId: string;
  readonly reason: string;
  readonly createdAt: Date;
}

export type CreateEducationPlanRevisionResult =
  | {
      readonly status: 'CREATED';
      readonly request: EducationPlanRevisionRequest;
    }
  | {
      readonly status: 'SOURCE_NOT_ELIGIBLE' | 'SOURCE_SUPERSEDED' | 'ALREADY_PENDING';
    };

export interface ListEducationPlanRevisionRequestsRecord {
  readonly schoolUnitId: string;
  readonly requesterMembershipId: string;
  readonly sourceEducationPlanId: string;
}

export interface ListPendingEducationPlanRevisionRequestsRecord {
  readonly schoolUnitId: string;
  readonly actorMembershipId: string;
}

export interface DecideEducationPlanRevisionRecord {
  readonly schoolUnitId: string;
  readonly reviewerMembershipId: string;
  readonly requestId: string;
  readonly decisionNote: string | null;
  readonly decidedAt: Date;
}

export type ApproveEducationPlanRevisionResult =
  | {
      readonly status: 'APPROVED';
      readonly result: EducationPlanRevisionDecisionResult;
    }
  | {
      readonly status:
        | 'REQUEST_NOT_FOUND'
        | 'REQUEST_NOT_PENDING'
        | 'FORBIDDEN'
        | 'SOURCE_NOT_ELIGIBLE'
        | 'SOURCE_SNAPSHOT_MISMATCH'
        | 'SOURCE_SUPERSEDED';
    };

export type RejectEducationPlanRevisionResult =
  | {
      readonly status: 'REJECTED';
      readonly result: EducationPlanRevisionDecisionResult;
    }
  | {
      readonly status: 'REQUEST_NOT_FOUND' | 'REQUEST_NOT_PENDING' | 'FORBIDDEN';
    };

export interface EducationPlanRevisionRepository {
  createRequest(
    input: CreateEducationPlanRevisionRecord,
  ): Promise<CreateEducationPlanRevisionResult>;

  listOwnRequests(
    input: ListEducationPlanRevisionRequestsRecord,
  ): Promise<readonly EducationPlanRevisionRequest[] | null>;

  listPendingRequests(
    input: ListPendingEducationPlanRevisionRequestsRecord,
  ): Promise<readonly EducationPlanRevisionPendingItem[] | null>;

  approve(input: DecideEducationPlanRevisionRecord): Promise<ApproveEducationPlanRevisionResult>;

  reject(input: DecideEducationPlanRevisionRecord): Promise<RejectEducationPlanRevisionResult>;
}
