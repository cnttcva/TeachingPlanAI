import { and, eq, inArray, isNotNull, isNull, sql } from 'drizzle-orm';

import type { Database } from '../../client.js';
import { schoolUnitMemberships } from '../../schema/identity-access/school-unit-membership.js';
import { users } from '../../schema/identity-access/user.js';
import { subjectGroupMemberships, subjectGroups } from '../../schema/organization/subject-group.js';
import { educationPlans } from '../../schema/planning/education-plan.js';
import {
  subjectGroupPlanResolutions,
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
      .limit(1)
      .for('update');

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
        previousPlanId: educationPlans.previousPlanId,
        subjectName: educationPlans.subjectName,
        gradeLevel: educationPlans.gradeLevel,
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

    const finalizedReplacementRows = await transaction
      .select({
        id: educationPlans.id,
      })
      .from(educationPlans)
      .where(
        and(
          eq(educationPlans.schoolUnitId, input.schoolUnitId),
          eq(educationPlans.academicYear, plan.academicYear),
          eq(educationPlans.previousPlanId, eligibleSource.educationPlanId),
          eq(educationPlans.status, 'FINALIZED'),
        ),
      )
      .limit(1);

    if (finalizedReplacementRows[0] !== undefined) {
      return {
        status: 'SOURCE_NOT_ELIGIBLE',
      };
    }

    const existingSelectedRows = await transaction
      .select({
        id: subjectGroupPlanSources.id,
      })
      .from(subjectGroupPlanSources)
      .where(
        and(
          eq(subjectGroupPlanSources.subjectGroupPlanId, plan.id),
          eq(subjectGroupPlanSources.educationPlanId, eligibleSource.educationPlanId),
        ),
      )
      .limit(1);

    if (existingSelectedRows[0] !== undefined) {
      return {
        status: 'ALREADY_ADDED',
      };
    }

    const ancestorEducationPlanIds: string[] = [];
    const visitedEducationPlanIds = new Set<string>([eligibleSource.educationPlanId]);
    let previousPlanId = eligibleSource.previousPlanId;

    while (previousPlanId !== null) {
      if (visitedEducationPlanIds.has(previousPlanId)) {
        return {
          status: 'SOURCE_NOT_ELIGIBLE',
        };
      }

      visitedEducationPlanIds.add(previousPlanId);

      const ancestorRows = await transaction
        .select({
          id: educationPlans.id,
          previousPlanId: educationPlans.previousPlanId,
        })
        .from(educationPlans)
        .where(
          and(
            eq(educationPlans.id, previousPlanId),
            eq(educationPlans.schoolUnitId, input.schoolUnitId),
            eq(educationPlans.academicYear, plan.academicYear),
          ),
        )
        .limit(1);

      const ancestor = ancestorRows[0];

      if (ancestor === undefined) {
        return {
          status: 'SOURCE_NOT_ELIGIBLE',
        };
      }

      ancestorEducationPlanIds.push(ancestor.id);
      previousPlanId = ancestor.previousPlanId;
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

    if (ancestorEducationPlanIds.length > 0) {
      await transaction
        .delete(subjectGroupPlanSources)
        .where(
          and(
            eq(subjectGroupPlanSources.subjectGroupPlanId, plan.id),
            inArray(subjectGroupPlanSources.educationPlanId, ancestorEducationPlanIds),
          ),
        );
    }

    await transaction
      .delete(subjectGroupPlanResolutions)
      .where(
        and(
          eq(subjectGroupPlanResolutions.subjectGroupPlanId, plan.id),
          eq(subjectGroupPlanResolutions.subjectName, eligibleSource.subjectName),
          eq(subjectGroupPlanResolutions.gradeLevel, eligibleSource.gradeLevel),
        ),
      );

    const invalidatedPlanRows = await transaction
      .update(subjectGroupPlans)
      .set({
        structuredContent: null,
        revision: sql`${subjectGroupPlans.revision} + 1`,
        updatedAt: sql`now()`,
      })
      .where(
        and(
          eq(subjectGroupPlans.id, plan.id),
          eq(subjectGroupPlans.schoolUnitId, input.schoolUnitId),
          eq(subjectGroupPlans.status, 'DRAFT'),
        ),
      )
      .returning({
        id: subjectGroupPlans.id,
      });

    if (invalidatedPlanRows[0] === undefined) {
      throw new Error('DRAFT Subject Group Plan changed while its source set was being updated.');
    }

    return {
      status: 'ADDED',
      source: insertedSource,
    };
  });
}
