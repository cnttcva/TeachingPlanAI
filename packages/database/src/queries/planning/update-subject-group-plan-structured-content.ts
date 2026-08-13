import { and, eq, isNull, sql } from 'drizzle-orm';

import type { Database } from '../../client.js';
import { schoolUnitMemberships } from '../../schema/identity-access/school-unit-membership.js';
import { subjectGroupMemberships, subjectGroups } from '../../schema/organization/subject-group.js';
import {
  subjectGroupPlans,
  type SubjectGroupPlanStatus,
  type SubjectGroupPlanStructuredContentRecord,
} from '../../schema/planning/subject-group-plan.js';

export interface UpdateSubjectGroupPlanStructuredContentInput {
  readonly schoolUnitId: string;
  readonly actorMembershipId: string;
  readonly subjectGroupPlanId: string;
  readonly structuredContent: SubjectGroupPlanStructuredContentRecord;
  readonly updatedAt: Date;
}

export interface DatabaseUpdatedSubjectGroupPlanStructuredContentSnapshot {
  readonly subjectGroupPlanId: string;
  readonly planRevision: number;
  readonly planStatus: SubjectGroupPlanStatus;
  readonly structuredContent: SubjectGroupPlanStructuredContentRecord | null;
}

export type UpdateSubjectGroupPlanStructuredContentResult =
  | {
      readonly status: 'UPDATED';
      readonly snapshot: DatabaseUpdatedSubjectGroupPlanStructuredContentSnapshot;
    }
  | {
      readonly status: 'FORBIDDEN';
    }
  | {
      readonly status: 'PLAN_NOT_DRAFT';
    };

export async function updateSubjectGroupPlanStructuredContent(
  database: Database,
  input: UpdateSubjectGroupPlanStructuredContentInput,
): Promise<UpdateSubjectGroupPlanStructuredContentResult> {
  return await database.transaction(async (transaction) => {
    const accessibleRows = await transaction
      .select({
        id: subjectGroupPlans.id,
        status: subjectGroupPlans.status,
      })
      .from(subjectGroupPlans)
      .innerJoin(
        subjectGroups,
        and(
          eq(subjectGroups.id, subjectGroupPlans.subjectGroupId),
          eq(subjectGroups.schoolUnitId, input.schoolUnitId),
          eq(subjectGroups.status, 'ACTIVE'),
        ),
      )
      .innerJoin(
        subjectGroupMemberships,
        and(
          eq(subjectGroupMemberships.subjectGroupId, subjectGroupPlans.subjectGroupId),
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
          eq(subjectGroupPlans.id, input.subjectGroupPlanId),
          eq(subjectGroupPlans.schoolUnitId, input.schoolUnitId),
        ),
      )
      .limit(1);

    const accessiblePlan = accessibleRows[0];

    if (accessiblePlan === undefined) {
      return {
        status: 'FORBIDDEN',
      };
    }

    if (accessiblePlan.status !== 'DRAFT') {
      return {
        status: 'PLAN_NOT_DRAFT',
      };
    }

    const updatedRows = await transaction
      .update(subjectGroupPlans)
      .set({
        structuredContent: input.structuredContent,
        revision: sql`${subjectGroupPlans.revision} + 1`,
        updatedAt: input.updatedAt,
      })
      .where(
        and(
          eq(subjectGroupPlans.id, input.subjectGroupPlanId),
          eq(subjectGroupPlans.schoolUnitId, input.schoolUnitId),
          eq(subjectGroupPlans.status, 'DRAFT'),
        ),
      )
      .returning({
        subjectGroupPlanId: subjectGroupPlans.id,
        planRevision: subjectGroupPlans.revision,
        planStatus: subjectGroupPlans.status,
        structuredContent: subjectGroupPlans.structuredContent,
      });

    const snapshot = updatedRows[0];

    if (snapshot === undefined) {
      return {
        status: 'PLAN_NOT_DRAFT',
      };
    }

    return {
      status: 'UPDATED',
      snapshot,
    };
  });
}