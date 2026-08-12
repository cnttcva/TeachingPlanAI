import { and, asc, eq, isNull } from 'drizzle-orm';

import type { Database } from '../../client.js';
import { schoolUnitMemberships } from '../../schema/identity-access/school-unit-membership.js';
import { subjectGroupMemberships, subjectGroups } from '../../schema/organization/subject-group.js';
import {
  subjectGroupPlans,
  subjectGroupPlanSources,
} from '../../schema/planning/subject-group-plan.js';

export interface ReadSubjectGroupPlanDetailInput {
  readonly schoolUnitId: string;
  readonly actorMembershipId: string;
  readonly subjectGroupPlanId: string;
}

export interface SubjectGroupPlanDetailReadModel {
  readonly plan: {
    readonly id: string;
    readonly subjectGroupId: string;
    readonly academicYear: string;
    readonly status: 'DRAFT' | 'FINALIZED';
    readonly revision: number;
    readonly createdAt: Date;
    readonly updatedAt: Date;
    readonly finalizedAt: Date | null;
  };
  readonly sources: readonly {
    readonly educationPlanId: string;
    readonly sourceRevision: number;
    readonly sourceFinalizedAt: Date;
  }[];
}

export async function readSubjectGroupPlanDetail(
  database: Database,
  input: ReadSubjectGroupPlanDetailInput,
): Promise<SubjectGroupPlanDetailReadModel | null> {
  const planRows = await database
    .select({
      id: subjectGroupPlans.id,
      subjectGroupId: subjectGroupPlans.subjectGroupId,
      academicYear: subjectGroupPlans.academicYear,
      status: subjectGroupPlans.status,
      revision: subjectGroupPlans.revision,
      createdAt: subjectGroupPlans.createdAt,
      updatedAt: subjectGroupPlans.updatedAt,
      finalizedAt: subjectGroupPlans.finalizedAt,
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
    return null;
  }

  const sources = await database
    .select({
      educationPlanId: subjectGroupPlanSources.educationPlanId,
      sourceRevision: subjectGroupPlanSources.sourceRevision,
      sourceFinalizedAt: subjectGroupPlanSources.sourceFinalizedAt,
    })
    .from(subjectGroupPlanSources)
    .where(eq(subjectGroupPlanSources.subjectGroupPlanId, plan.id))
    .orderBy(asc(subjectGroupPlanSources.createdAt), asc(subjectGroupPlanSources.educationPlanId));

  return {
    plan,
    sources,
  };
}
