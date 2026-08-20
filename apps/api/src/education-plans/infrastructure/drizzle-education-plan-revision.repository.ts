import type {
  EducationPlan as EducationPlanContract,
  EducationPlanRevisionDecisionResult,
  EducationPlanRevisionPendingItem,
  EducationPlanRevisionRequest as EducationPlanRevisionRequestContract,
} from '@teaching-plan-ai/contracts';
import {
  approveEducationPlanRevisionRequest,
  createEducationPlanRevisionRequest,
  listEducationPlanRevisionRequestsForOwner,
  listPendingEducationPlanRevisionRequestsForLeader,
  rejectEducationPlanRevisionRequest,
  type EducationPlan as DatabaseEducationPlan,
  type EducationPlanRevisionPendingReadModel,
  type EducationPlanRevisionRequest as DatabaseEducationPlanRevisionRequest,
} from '@teaching-plan-ai/database';
import { Injectable } from '@nestjs/common';

import type {
  ApproveEducationPlanRevisionResult,
  CreateEducationPlanRevisionRecord,
  CreateEducationPlanRevisionResult,
  DecideEducationPlanRevisionRecord,
  EducationPlanRevisionRepository,
  ListEducationPlanRevisionRequestsRecord,
  ListPendingEducationPlanRevisionRequestsRecord,
  RejectEducationPlanRevisionResult,
} from '../application/education-plan-revision.repository-port';
// eslint-disable-next-line @typescript-eslint/consistent-type-imports -- NestJS dependency injection requires the runtime class.
import { DatabaseService } from '../../infrastructure/database/database.service';

function toRequestContract(
  row: DatabaseEducationPlanRevisionRequest,
): EducationPlanRevisionRequestContract {
  return {
    id: row.id,
    sourceEducationPlanId: row.sourceEducationPlanId,
    sourcePlanRevision: row.sourcePlanRevision,
    sourceFinalizedAt: row.sourceFinalizedAt.toISOString(),
    subjectGroupId: row.subjectGroupId,
    requesterMembershipId: row.requesterMembershipId,
    reason: row.reason,
    status: row.status,
    reviewerMembershipId: row.reviewerMembershipId,
    decisionNote: row.decisionNote,
    decidedAt: row.decidedAt?.toISOString() ?? null,
    replacementEducationPlanId: row.replacementEducationPlanId,
    revision: row.revision,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function toPlanContract(row: DatabaseEducationPlan): EducationPlanContract {
  return {
    id: row.id,
    title: row.title,
    academicYear: row.academicYear,
    subjectName: row.subjectName,
    gradeLevel: row.gradeLevel,
    status: row.status,
    previousPlanId: row.previousPlanId,
    planVersion: row.planVersion,
    revision: row.revision,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    finalizedAt: row.finalizedAt?.toISOString() ?? null,
  };
}

function toPendingContract(
  row: EducationPlanRevisionPendingReadModel,
): EducationPlanRevisionPendingItem {
  return {
    request: toRequestContract(row.request),
    sourcePlan: {
      ...row.sourcePlan,
      finalizedAt: row.request.sourceFinalizedAt.toISOString(),
    },
    requester: row.requester,
    subjectGroup: row.subjectGroup,
  };
}

@Injectable()
export class DrizzleEducationPlanRevisionRepository implements EducationPlanRevisionRepository {
  constructor(private readonly databaseService: DatabaseService) {}

  async createRequest(
    input: CreateEducationPlanRevisionRecord,
  ): Promise<CreateEducationPlanRevisionResult> {
    const result = await createEducationPlanRevisionRequest(
      this.databaseService.database,
      input,
    );

    return result.status === 'CREATED'
      ? {
          status: 'CREATED',
          request: toRequestContract(result.request),
        }
      : result;
  }

  async listOwnRequests(
    input: ListEducationPlanRevisionRequestsRecord,
  ): Promise<readonly EducationPlanRevisionRequestContract[] | null> {
    const rows = await listEducationPlanRevisionRequestsForOwner(
      this.databaseService.database,
      input,
    );

    return rows === null ? null : rows.map(toRequestContract);
  }

  async listPendingRequests(
    input: ListPendingEducationPlanRevisionRequestsRecord,
  ): Promise<readonly EducationPlanRevisionPendingItem[] | null> {
    const rows = await listPendingEducationPlanRevisionRequestsForLeader(
      this.databaseService.database,
      input,
    );

    return rows === null ? null : rows.map(toPendingContract);
  }

  async approve(
    input: DecideEducationPlanRevisionRecord,
  ): Promise<ApproveEducationPlanRevisionResult> {
    const result = await approveEducationPlanRevisionRequest(
      this.databaseService.database,
      input,
    );

    if (result.status !== 'APPROVED') {
      return result;
    }

    const decision: EducationPlanRevisionDecisionResult = {
      request: toRequestContract(result.request),
      replacementPlan: toPlanContract(result.replacementPlan),
    };

    return {
      status: 'APPROVED',
      result: decision,
    };
  }

  async reject(
    input: DecideEducationPlanRevisionRecord,
  ): Promise<RejectEducationPlanRevisionResult> {
    const result = await rejectEducationPlanRevisionRequest(
      this.databaseService.database,
      input,
    );

    if (result.status !== 'REJECTED') {
      return result;
    }

    return {
      status: 'REJECTED',
      result: {
        request: toRequestContract(result.request),
        replacementPlan: null,
      },
    };
  }
}
