import { and, asc, desc, eq, isNull, sql } from 'drizzle-orm';

import type { Database } from '../../client.js';
import { schoolUnitMemberships } from '../../schema/identity-access/school-unit-membership.js';
import { users } from '../../schema/identity-access/user.js';
import {
  subjectGroupMemberships,
  subjectGroups,
} from '../../schema/organization/subject-group.js';
import {
  educationPlanRevisionRequests,
  educationPlans,
  type EducationPlan,
  type EducationPlanRevisionRequest,
} from '../../schema/planning/education-plan.js';

export interface CreateEducationPlanRevisionRequestInput {
  readonly schoolUnitId: string;
  readonly requesterMembershipId: string;
  readonly sourceEducationPlanId: string;
  readonly reason: string;
  readonly createdAt: Date;
}

export type CreateEducationPlanRevisionRequestResult =
  | {
      readonly status: 'CREATED';
      readonly request: EducationPlanRevisionRequest;
    }
  | {
      readonly status: 'SOURCE_NOT_ELIGIBLE';
    }
  | {
      readonly status: 'SOURCE_SUPERSEDED';
    }
  | {
      readonly status: 'ALREADY_PENDING';
    };

export interface ApproveEducationPlanRevisionRequestInput {
  readonly schoolUnitId: string;
  readonly reviewerMembershipId: string;
  readonly requestId: string;
  readonly decisionNote: string | null;
  readonly decidedAt: Date;
}

export type ApproveEducationPlanRevisionRequestResult =
  | {
      readonly status: 'APPROVED';
      readonly request: EducationPlanRevisionRequest;
      readonly replacementPlan: EducationPlan;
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

export interface RejectEducationPlanRevisionRequestInput {
  readonly schoolUnitId: string;
  readonly reviewerMembershipId: string;
  readonly requestId: string;
  readonly decisionNote: string | null;
  readonly decidedAt: Date;
}

export type RejectEducationPlanRevisionRequestResult =
  | {
      readonly status: 'REJECTED';
      readonly request: EducationPlanRevisionRequest;
    }
  | {
      readonly status: 'REQUEST_NOT_FOUND' | 'REQUEST_NOT_PENDING' | 'FORBIDDEN';
    };


export interface ListEducationPlanRevisionRequestsForOwnerInput {
  readonly schoolUnitId: string;
  readonly requesterMembershipId: string;
  readonly sourceEducationPlanId: string;
}

export interface ListPendingEducationPlanRevisionRequestsForLeaderInput {
  readonly schoolUnitId: string;
  readonly actorMembershipId: string;
}

export interface EducationPlanRevisionPendingReadModel {
  readonly request: EducationPlanRevisionRequest;
  readonly sourcePlan: {
    readonly id: string;
    readonly title: string;
    readonly academicYear: string;
    readonly subjectName: string;
    readonly gradeLevel: number;
    readonly planVersion: number;
  };
  readonly requester: {
    readonly membershipId: string;
    readonly displayName: string;
  };
  readonly subjectGroup: {
    readonly id: string;
    readonly name: string;
  };
}
export interface EducationPlanRevisionSourceSnapshot {
  readonly status: EducationPlan['status'];
  readonly revision: number;
  readonly finalizedAt: Date | null;
}

export interface ExpectedEducationPlanRevisionSourceSnapshot {
  readonly sourcePlanRevision: number;
  readonly sourceFinalizedAt: Date;
}

export function isEducationPlanRevisionSourceSnapshotCurrent(
  source: EducationPlanRevisionSourceSnapshot,
  expected: ExpectedEducationPlanRevisionSourceSnapshot,
): boolean {
  return (
    source.status === 'FINALIZED' &&
    source.revision === expected.sourcePlanRevision &&
    source.finalizedAt !== null &&
    source.finalizedAt.getTime() === expected.sourceFinalizedAt.getTime()
  );
}

export function getNextEducationPlanVersion(currentPlanVersion: number): number {
  if (
    !Number.isSafeInteger(currentPlanVersion) ||
    currentPlanVersion < 1 ||
    currentPlanVersion >= Number.MAX_SAFE_INTEGER
  ) {
    throw new Error('Education Plan version is outside the supported range.');
  }

  return currentPlanVersion + 1;
}

function requireReason(reason: string): string {
  const normalized = reason.trim();

  if (normalized.length < 1 || normalized.length > 4000) {
    throw new Error('Education Plan revision reason must contain 1-4000 characters.');
  }

  return normalized;
}

function normalizeDecisionNote(decisionNote: string | null): string | null {
  if (decisionNote === null) {
    return null;
  }

  const normalized = decisionNote.trim();

  if (normalized.length === 0) {
    return null;
  }

  if (normalized.length > 4000) {
    throw new Error('Education Plan revision decision note must not exceed 4000 characters.');
  }

  return normalized;
}

async function hasActiveSubjectGroupMembership(
  transaction: Parameters<Parameters<Database['transaction']>[0]>[0],
  input: {
    readonly schoolUnitId: string;
    readonly membershipId: string;
    readonly subjectGroupId: string;
  },
): Promise<boolean> {
  const rows = await transaction
    .select({
      membershipId: schoolUnitMemberships.id,
    })
    .from(schoolUnitMemberships)
    .innerJoin(
      subjectGroupMemberships,
      and(
        eq(subjectGroupMemberships.schoolUnitMembershipId, schoolUnitMemberships.id),
        eq(subjectGroupMemberships.subjectGroupId, input.subjectGroupId),
        eq(subjectGroupMemberships.status, 'ACTIVE'),
        isNull(subjectGroupMemberships.endedAt),
      ),
    )
    .innerJoin(
      subjectGroups,
      and(
        eq(subjectGroups.id, subjectGroupMemberships.subjectGroupId),
        eq(subjectGroups.schoolUnitId, input.schoolUnitId),
        eq(subjectGroups.status, 'ACTIVE'),
      ),
    )
    .where(
      and(
        eq(schoolUnitMemberships.id, input.membershipId),
        eq(schoolUnitMemberships.schoolUnitId, input.schoolUnitId),
        eq(schoolUnitMemberships.status, 'ACTIVE'),
        isNull(schoolUnitMemberships.endedAt),
      ),
    )
    .limit(1);

  return rows[0] !== undefined;
}


export async function listEducationPlanRevisionRequestsForOwner(
  database: Database,
  input: ListEducationPlanRevisionRequestsForOwnerInput,
): Promise<readonly EducationPlanRevisionRequest[] | null> {
  const sourceRows = await database
    .select({
      id: educationPlans.id,
    })
    .from(educationPlans)
    .where(
      and(
        eq(educationPlans.id, input.sourceEducationPlanId),
        eq(educationPlans.schoolUnitId, input.schoolUnitId),
        eq(educationPlans.ownerMembershipId, input.requesterMembershipId),
      ),
    )
    .limit(1);

  if (sourceRows[0] === undefined) {
    return null;
  }

  return await database
    .select()
    .from(educationPlanRevisionRequests)
    .where(
      and(
        eq(educationPlanRevisionRequests.schoolUnitId, input.schoolUnitId),
        eq(
          educationPlanRevisionRequests.requesterMembershipId,
          input.requesterMembershipId,
        ),
        eq(
          educationPlanRevisionRequests.sourceEducationPlanId,
          input.sourceEducationPlanId,
        ),
      ),
    )
    .orderBy(desc(educationPlanRevisionRequests.createdAt));
}

export async function listPendingEducationPlanRevisionRequestsForLeader(
  database: Database,
  input: ListPendingEducationPlanRevisionRequestsForLeaderInput,
): Promise<readonly EducationPlanRevisionPendingReadModel[] | null> {
  const groupRows = await database
    .select({
      id: subjectGroups.id,
      name: subjectGroups.name,
    })
    .from(subjectGroups)
    .innerJoin(
      subjectGroupMemberships,
      and(
        eq(subjectGroupMemberships.subjectGroupId, subjectGroups.id),
        eq(
          subjectGroupMemberships.schoolUnitMembershipId,
          input.actorMembershipId,
        ),
        eq(subjectGroupMemberships.status, 'ACTIVE'),
        isNull(subjectGroupMemberships.endedAt),
      ),
    )
    .innerJoin(
      schoolUnitMemberships,
      and(
        eq(schoolUnitMemberships.id, input.actorMembershipId),
        eq(schoolUnitMemberships.schoolUnitId, input.schoolUnitId),
        eq(schoolUnitMemberships.status, 'ACTIVE'),
        isNull(schoolUnitMemberships.endedAt),
      ),
    )
    .where(
      and(
        eq(subjectGroups.schoolUnitId, input.schoolUnitId),
        eq(subjectGroups.status, 'ACTIVE'),
      ),
    )
    .limit(2);

  if (groupRows.length === 0) {
    return null;
  }

  if (groupRows.length > 1) {
    throw new Error(
      'Active SchoolUnitMembership resolved to more than one active Subject Group.',
    );
  }

  const group = groupRows[0];

  if (group === undefined) {
    return null;
  }

  const rows = await database
    .select({
      request: educationPlanRevisionRequests,
      sourcePlan: {
        id: educationPlans.id,
        title: educationPlans.title,
        academicYear: educationPlans.academicYear,
        subjectName: educationPlans.subjectName,
        gradeLevel: educationPlans.gradeLevel,
        planVersion: educationPlans.planVersion,
      },
      requester: {
        membershipId: schoolUnitMemberships.id,
        displayName: users.displayName,
      },
    })
    .from(educationPlanRevisionRequests)
    .innerJoin(
      educationPlans,
      and(
        eq(educationPlans.id, educationPlanRevisionRequests.sourceEducationPlanId),
        eq(educationPlans.schoolUnitId, input.schoolUnitId),
      ),
    )
    .innerJoin(
      schoolUnitMemberships,
      and(
        eq(
          schoolUnitMemberships.id,
          educationPlanRevisionRequests.requesterMembershipId,
        ),
        eq(schoolUnitMemberships.schoolUnitId, input.schoolUnitId),
      ),
    )
    .innerJoin(users, eq(users.id, schoolUnitMemberships.userId))
    .where(
      and(
        eq(educationPlanRevisionRequests.schoolUnitId, input.schoolUnitId),
        eq(educationPlanRevisionRequests.subjectGroupId, group.id),
        eq(educationPlanRevisionRequests.status, 'PENDING'),
      ),
    )
    .orderBy(asc(educationPlanRevisionRequests.createdAt));

  return rows.map((row) => ({
    ...row,
    subjectGroup: group,
  }));
}
export async function createEducationPlanRevisionRequest(
  database: Database,
  input: CreateEducationPlanRevisionRequestInput,
): Promise<CreateEducationPlanRevisionRequestResult> {
  const reason = requireReason(input.reason);

  return await database.transaction(async (transaction) => {
    const sourceRows = await transaction
      .select({
        id: educationPlans.id,
        revision: educationPlans.revision,
        finalizedAt: educationPlans.finalizedAt,
        subjectGroupId: subjectGroups.id,
      })
      .from(educationPlans)
      .innerJoin(
        schoolUnitMemberships,
        and(
          eq(schoolUnitMemberships.id, educationPlans.ownerMembershipId),
          eq(schoolUnitMemberships.schoolUnitId, input.schoolUnitId),
          eq(schoolUnitMemberships.status, 'ACTIVE'),
          isNull(schoolUnitMemberships.endedAt),
        ),
      )
      .innerJoin(
        subjectGroupMemberships,
        and(
          eq(
            subjectGroupMemberships.schoolUnitMembershipId,
            educationPlans.ownerMembershipId,
          ),
          eq(subjectGroupMemberships.status, 'ACTIVE'),
          isNull(subjectGroupMemberships.endedAt),
        ),
      )
      .innerJoin(
        subjectGroups,
        and(
          eq(subjectGroups.id, subjectGroupMemberships.subjectGroupId),
          eq(subjectGroups.schoolUnitId, input.schoolUnitId),
          eq(subjectGroups.status, 'ACTIVE'),
        ),
      )
      .where(
        and(
          eq(educationPlans.id, input.sourceEducationPlanId),
          eq(educationPlans.schoolUnitId, input.schoolUnitId),
          eq(educationPlans.ownerMembershipId, input.requesterMembershipId),
          eq(educationPlans.status, 'FINALIZED'),
        ),
      )
      .limit(1);

    const source = sourceRows[0];

    if (source === undefined || source.finalizedAt === null) {
      return { status: 'SOURCE_NOT_ELIGIBLE' };
    }

    const existingReplacementRows = await transaction
      .select({ id: educationPlans.id })
      .from(educationPlans)
      .where(
        and(
          eq(educationPlans.schoolUnitId, input.schoolUnitId),
          eq(educationPlans.previousPlanId, source.id),
        ),
      )
      .limit(1);

    if (existingReplacementRows[0] !== undefined) {
      return { status: 'SOURCE_SUPERSEDED' };
    }

    const insertedRows = await transaction
      .insert(educationPlanRevisionRequests)
      .values({
        schoolUnitId: input.schoolUnitId,
        sourceEducationPlanId: source.id,
        sourcePlanRevision: source.revision,
        sourceFinalizedAt: source.finalizedAt,
        subjectGroupId: source.subjectGroupId,
        requesterMembershipId: input.requesterMembershipId,
        reason,
        status: 'PENDING',
        reviewerMembershipId: null,
        decisionNote: null,
        decidedAt: null,
        replacementEducationPlanId: null,
        revision: 1,
        createdAt: input.createdAt,
        updatedAt: input.createdAt,
      })
      .onConflictDoNothing()
      .returning();

    const request = insertedRows[0];

    if (request === undefined) {
      return { status: 'ALREADY_PENDING' };
    }

    return {
      status: 'CREATED',
      request,
    };
  });
}

export async function approveEducationPlanRevisionRequest(
  database: Database,
  input: ApproveEducationPlanRevisionRequestInput,
): Promise<ApproveEducationPlanRevisionRequestResult> {
  const decisionNote = normalizeDecisionNote(input.decisionNote);

  return await database.transaction(async (transaction) => {
    const requestRows = await transaction
      .select()
      .from(educationPlanRevisionRequests)
      .where(
        and(
          eq(educationPlanRevisionRequests.id, input.requestId),
          eq(educationPlanRevisionRequests.schoolUnitId, input.schoolUnitId),
        ),
      )
      .limit(1)
      .for('update');

    const request = requestRows[0];

    if (request === undefined) {
      return { status: 'REQUEST_NOT_FOUND' };
    }

    if (request.status !== 'PENDING') {
      return { status: 'REQUEST_NOT_PENDING' };
    }

    const reviewerAllowed = await hasActiveSubjectGroupMembership(transaction, {
      schoolUnitId: input.schoolUnitId,
      membershipId: input.reviewerMembershipId,
      subjectGroupId: request.subjectGroupId,
    });

    if (!reviewerAllowed) {
      return { status: 'FORBIDDEN' };
    }

    const sourceRows = await transaction
      .select()
      .from(educationPlans)
      .where(
        and(
          eq(educationPlans.id, request.sourceEducationPlanId),
          eq(educationPlans.schoolUnitId, input.schoolUnitId),
        ),
      )
      .limit(1);

    const source = sourceRows[0];

    if (source === undefined) {
      return { status: 'SOURCE_NOT_ELIGIBLE' };
    }

    if (
      !isEducationPlanRevisionSourceSnapshotCurrent(source, {
        sourcePlanRevision: request.sourcePlanRevision,
        sourceFinalizedAt: request.sourceFinalizedAt,
      })
    ) {
      return { status: 'SOURCE_SNAPSHOT_MISMATCH' };
    }

    const ownerStillEligible = await hasActiveSubjectGroupMembership(transaction, {
      schoolUnitId: input.schoolUnitId,
      membershipId: source.ownerMembershipId,
      subjectGroupId: request.subjectGroupId,
    });

    if (!ownerStillEligible) {
      return { status: 'SOURCE_NOT_ELIGIBLE' };
    }

    const existingReplacementRows = await transaction
      .select({ id: educationPlans.id })
      .from(educationPlans)
      .where(
        and(
          eq(educationPlans.schoolUnitId, input.schoolUnitId),
          eq(educationPlans.previousPlanId, source.id),
        ),
      )
      .limit(1);

    if (existingReplacementRows[0] !== undefined) {
      return { status: 'SOURCE_SUPERSEDED' };
    }

    const replacementRows = await transaction
      .insert(educationPlans)
      .values({
        schoolUnitId: source.schoolUnitId,
        ownerMembershipId: source.ownerMembershipId,
        previousPlanId: source.id,
        planVersion: getNextEducationPlanVersion(source.planVersion),
        title: source.title,
        academicYear: source.academicYear,
        subjectName: source.subjectName,
        gradeLevel: source.gradeLevel,
        subjectGroupName: source.subjectGroupName,
        signingPlace: source.signingPlace,
        signingDate: source.signingDate,
        contentText: source.contentText,
        conditions: source.conditions,
        structuredContent: source.structuredContent,
        status: 'DRAFT',
        finalizedAt: null,
        revision: 1,
        createdAt: input.decidedAt,
        updatedAt: input.decidedAt,
      })
      .onConflictDoNothing()
      .returning();

    const replacementPlan = replacementRows[0];

    if (replacementPlan === undefined) {
      return { status: 'SOURCE_SUPERSEDED' };
    }

    const decidedRows = await transaction
      .update(educationPlanRevisionRequests)
      .set({
        status: 'APPROVED',
        reviewerMembershipId: input.reviewerMembershipId,
        decisionNote,
        decidedAt: input.decidedAt,
        replacementEducationPlanId: replacementPlan.id,
        revision: sql`${educationPlanRevisionRequests.revision} + 1`,
        updatedAt: input.decidedAt,
      })
      .where(
        and(
          eq(educationPlanRevisionRequests.id, request.id),
          eq(educationPlanRevisionRequests.schoolUnitId, input.schoolUnitId),
          eq(educationPlanRevisionRequests.status, 'PENDING'),
          eq(educationPlanRevisionRequests.revision, request.revision),
        ),
      )
      .returning();

    const decidedRequest = decidedRows[0];

    if (decidedRequest === undefined) {
      throw new Error(
        'Revision request changed while the approval transaction held its row lock.',
      );
    }

    return {
      status: 'APPROVED',
      request: decidedRequest,
      replacementPlan,
    };
  });
}

export async function rejectEducationPlanRevisionRequest(
  database: Database,
  input: RejectEducationPlanRevisionRequestInput,
): Promise<RejectEducationPlanRevisionRequestResult> {
  const decisionNote = normalizeDecisionNote(input.decisionNote);

  return await database.transaction(async (transaction) => {
    const requestRows = await transaction
      .select()
      .from(educationPlanRevisionRequests)
      .where(
        and(
          eq(educationPlanRevisionRequests.id, input.requestId),
          eq(educationPlanRevisionRequests.schoolUnitId, input.schoolUnitId),
        ),
      )
      .limit(1)
      .for('update');

    const request = requestRows[0];

    if (request === undefined) {
      return { status: 'REQUEST_NOT_FOUND' };
    }

    if (request.status !== 'PENDING') {
      return { status: 'REQUEST_NOT_PENDING' };
    }

    const reviewerAllowed = await hasActiveSubjectGroupMembership(transaction, {
      schoolUnitId: input.schoolUnitId,
      membershipId: input.reviewerMembershipId,
      subjectGroupId: request.subjectGroupId,
    });

    if (!reviewerAllowed) {
      return { status: 'FORBIDDEN' };
    }

    const decidedRows = await transaction
      .update(educationPlanRevisionRequests)
      .set({
        status: 'REJECTED',
        reviewerMembershipId: input.reviewerMembershipId,
        decisionNote,
        decidedAt: input.decidedAt,
        replacementEducationPlanId: null,
        revision: sql`${educationPlanRevisionRequests.revision} + 1`,
        updatedAt: input.decidedAt,
      })
      .where(
        and(
          eq(educationPlanRevisionRequests.id, request.id),
          eq(educationPlanRevisionRequests.schoolUnitId, input.schoolUnitId),
          eq(educationPlanRevisionRequests.status, 'PENDING'),
          eq(educationPlanRevisionRequests.revision, request.revision),
        ),
      )
      .returning();

    const decidedRequest = decidedRows[0];

    if (decidedRequest === undefined) {
      throw new Error(
        'Revision request changed while the rejection transaction held its row lock.',
      );
    }

    return {
      status: 'REJECTED',
      request: decidedRequest,
    };
  });
}
