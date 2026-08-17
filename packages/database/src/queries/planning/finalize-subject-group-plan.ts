import { and, eq, isNull } from 'drizzle-orm';

import type { Database } from '../../client.js';
import { schoolUnitMemberships } from '../../schema/identity-access/school-unit-membership.js';
import { subjectGroupMemberships, subjectGroups } from '../../schema/organization/subject-group.js';
import {
  subjectGroupPlans,
  subjectGroupPlanSources,
  type SubjectGroupPlanRecord,
} from '../../schema/planning/subject-group-plan.js';

export interface FinalizeSubjectGroupPlanInput {
  readonly schoolUnitId: string;
  readonly actorMembershipId: string;
  readonly subjectGroupPlanId: string;
  readonly finalizedAt: Date;
}

export type FinalizeSubjectGroupPlanResult =
  | {
      readonly status: 'FINALIZED';
      readonly plan: SubjectGroupPlanRecord;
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

export async function finalizeSubjectGroupPlan(
  database: Database,
  input: FinalizeSubjectGroupPlanInput,
): Promise<FinalizeSubjectGroupPlanResult> {
  return await database.transaction(async (transaction) => {
    const accessibleRows = await transaction
      .select({
        id: subjectGroupPlans.id,
        status: subjectGroupPlans.status,
        revision: subjectGroupPlans.revision,
        structuredContent: subjectGroupPlans.structuredContent,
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

    if (
      accessiblePlan.structuredContent === null ||
      accessiblePlan.structuredContent.documents.length === 0
    ) {
      return {
        status: 'PLAN_INCOMPLETE',
      };
    }

    const sourceRows = await transaction
      .select({
        subjectGroupPlanId: subjectGroupPlanSources.subjectGroupPlanId,
      })
      .from(subjectGroupPlanSources)
      .where(eq(subjectGroupPlanSources.subjectGroupPlanId, input.subjectGroupPlanId))
      .limit(1);

    if (sourceRows[0] === undefined) {
      return {
        status: 'PLAN_INCOMPLETE',
      };
    }

    const updatedRows = await transaction
      .update(subjectGroupPlans)
      .set({
        status: 'FINALIZED',
        finalizedAt: input.finalizedAt,
        revision: accessiblePlan.revision + 1,
        updatedAt: input.finalizedAt,
      })
      .where(
        and(
          eq(subjectGroupPlans.id, input.subjectGroupPlanId),
          eq(subjectGroupPlans.schoolUnitId, input.schoolUnitId),
          eq(subjectGroupPlans.status, 'DRAFT'),
          eq(subjectGroupPlans.revision, accessiblePlan.revision),
        ),
      )
      .returning();

    const finalizedPlan = updatedRows[0];

    if (finalizedPlan === undefined) {
      return {
        status: 'PLAN_CHANGED',
      };
    }

    return {
      status: 'FINALIZED',
      plan: finalizedPlan,
    };
  });
}