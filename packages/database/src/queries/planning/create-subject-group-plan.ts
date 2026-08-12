import { and, eq, isNull } from 'drizzle-orm';

import type { Database } from '../../client.js';
import { schoolUnitMemberships } from '../../schema/identity-access/school-unit-membership.js';
import { subjectGroupMemberships, subjectGroups } from '../../schema/organization/subject-group.js';
import {
  subjectGroupPlans,
  type SubjectGroupPlanRecord,
} from '../../schema/planning/subject-group-plan.js';

export interface CreateSubjectGroupPlanDraftInput {
  readonly schoolUnitId: string;
  readonly actorMembershipId: string;
  readonly subjectGroupId: string;
  readonly academicYear: string;
}

export type CreateSubjectGroupPlanDraftResult =
  | {
      readonly status: 'CREATED';
      readonly plan: SubjectGroupPlanRecord;
    }
  | {
      readonly status: 'FORBIDDEN';
    }
  | {
      readonly status: 'ALREADY_EXISTS';
    };

export async function createSubjectGroupPlanDraft(
  database: Database,
  input: CreateSubjectGroupPlanDraftInput,
): Promise<CreateSubjectGroupPlanDraftResult> {
  return await database.transaction(async (transaction) => {
    const accessRows = await transaction
      .select({
        subjectGroupId: subjectGroups.id,
      })
      .from(subjectGroups)
      .innerJoin(
        subjectGroupMemberships,
        and(
          eq(subjectGroupMemberships.subjectGroupId, subjectGroups.id),
          eq(subjectGroupMemberships.schoolUnitMembershipId, input.actorMembershipId),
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
          eq(subjectGroups.id, input.subjectGroupId),
          eq(subjectGroups.schoolUnitId, input.schoolUnitId),
          eq(subjectGroups.status, 'ACTIVE'),
        ),
      )
      .limit(1);

    if (accessRows[0] === undefined) {
      return {
        status: 'FORBIDDEN',
      };
    }

    const insertedRows = await transaction
      .insert(subjectGroupPlans)
      .values({
        schoolUnitId: input.schoolUnitId,
        subjectGroupId: input.subjectGroupId,
        ownerMembershipId: input.actorMembershipId,
        academicYear: input.academicYear,
        status: 'DRAFT',
        finalizedAt: null,
        revision: 1,
      })
      .onConflictDoNothing()
      .returning();

    const plan = insertedRows[0];

    if (plan === undefined) {
      return {
        status: 'ALREADY_EXISTS',
      };
    }

    return {
      status: 'CREATED',
      plan,
    };
  });
}
