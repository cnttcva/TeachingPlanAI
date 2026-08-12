import { and, eq, isNotNull, isNull, sql } from 'drizzle-orm';

import type { Database } from '../../client.js';
import { schoolUnitMemberships } from '../../schema/identity-access/school-unit-membership.js';
import { users } from '../../schema/identity-access/user.js';
import { subjectGroupMemberships, subjectGroups } from '../../schema/organization/subject-group.js';
import { educationPlans } from '../../schema/planning/education-plan.js';
import {
  subjectGroupPlans,
  subjectGroupPlanSources,
  type SubjectGroupPlanSourceRecord,
} from '../../schema/planning/subject-group-plan.js';

export interface AddSubjectGroupPlanSourceInput {
  readonly schoolUnitId: string;
  readonly actorMembershipId: string;
  readonly subjectGroupPlanId: string;
  readonly educationPlanId: string;
}

export type AddSubjectGroupPlanSourceResult =
  | {
      readonly status: 'ADDED';
      readonly source: SubjectGroupPlanSourceRecord;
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

export async function addSubjectGroupPlanSource(
  database: Database,
  input: AddSubjectGroupPlanSourceInput,
): Promise<AddSubjectGroupPlanSourceResult> {
  return await database.transaction(async (transaction) => {
    const planRows = await transaction
      .select({
        id: subjectGroupPlans.id,
        subjectGroupId: subjectGroupPlans.subjectGroupId,
        academicYear: subjectGroupPlans.academicYear,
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

    const plan = planRows[0];

    if (plan === undefined) {
      return {
        status: 'FORBIDDEN',
      };
    }

    if (plan.status !== 'DRAFT') {
      return {
        status: 'PLAN_NOT_DRAFT',
      };
    }

    const sourceRows = await transaction
      .select({
        educationPlanId: educationPlans.id,
        sourceRevision: educationPlans.revision,
        sourceFinalizedAt: educationPlans.finalizedAt,
      })
      .from(educationPlans)
      .innerJoin(
        subjectGroupMemberships,
        and(
          eq(subjectGroupMemberships.schoolUnitMembershipId, educationPlans.ownerMembershipId),
          eq(subjectGroupMemberships.subjectGroupId, plan.subjectGroupId),
          eq(subjectGroupMemberships.status, 'ACTIVE'),
          isNull(subjectGroupMemberships.endedAt),
        ),
      )
      .innerJoin(
        schoolUnitMemberships,
        and(
          eq(schoolUnitMemberships.id, educationPlans.ownerMembershipId),
          eq(schoolUnitMemberships.schoolUnitId, input.schoolUnitId),
          eq(schoolUnitMemberships.status, 'ACTIVE'),
          isNull(schoolUnitMemberships.endedAt),
        ),
      )
      .innerJoin(users, and(eq(users.id, schoolUnitMemberships.userId), eq(users.status, 'ACTIVE')))
      .where(
        and(
          eq(educationPlans.id, input.educationPlanId),
          eq(educationPlans.schoolUnitId, input.schoolUnitId),
          eq(educationPlans.academicYear, plan.academicYear),
          eq(educationPlans.status, 'FINALIZED'),
          isNotNull(educationPlans.finalizedAt),
          isNotNull(educationPlans.structuredContent),
          sql`${educationPlans.structuredContent}->>'schemaVersion' = 'PL3/v1'`,
        ),
      )
      .limit(1);

    const eligibleSource = sourceRows[0];

    if (eligibleSource === undefined) {
      return {
        status: 'SOURCE_NOT_ELIGIBLE',
      };
    }

    if (eligibleSource.sourceFinalizedAt === null) {
      throw new Error('Eligible FINALIZED Education Plan source must have finalizedAt.');
    }

    const insertedRows = await transaction
      .insert(subjectGroupPlanSources)
      .values({
        subjectGroupPlanId: plan.id,
        educationPlanId: eligibleSource.educationPlanId,
        sourceRevision: eligibleSource.sourceRevision,
        sourceFinalizedAt: eligibleSource.sourceFinalizedAt,
        addedByMembershipId: input.actorMembershipId,
      })
      .onConflictDoNothing()
      .returning();

    const insertedSource = insertedRows[0];

    if (insertedSource === undefined) {
      return {
        status: 'ALREADY_ADDED',
      };
    }

    return {
      status: 'ADDED',
      source: insertedSource,
    };
  });
}
