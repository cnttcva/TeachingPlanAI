import { and, eq, isNull } from 'drizzle-orm';

import type { Database } from '../../client.js';
import { schoolUnitMemberships } from '../../schema/identity-access/school-unit-membership.js';
import {
  subjectGroupMemberships,
  subjectGroups,
  type SubjectGroupRecord,
} from '../../schema/organization/subject-group.js';
import {
  subjectGroupPlans,
  type SubjectGroupPlanRecord,
} from '../../schema/planning/subject-group-plan.js';

export interface ReadSubjectGroupPlanWorkspaceContextInput {
  readonly schoolUnitId: string;
  readonly actorMembershipId: string;
  readonly academicYear: string;
}

export interface SubjectGroupPlanWorkspaceContextReadModel {
  readonly subjectGroup: SubjectGroupRecord;
  readonly academicYear: string;
  readonly plan: SubjectGroupPlanRecord | null;
}

export async function readSubjectGroupPlanWorkspaceContext(
  database: Database,
  input: ReadSubjectGroupPlanWorkspaceContextInput,
): Promise<SubjectGroupPlanWorkspaceContextReadModel | null> {
  const rows = await database
    .select({
      subjectGroup: subjectGroups,
      plan: subjectGroupPlans,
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
    .leftJoin(
      subjectGroupPlans,
      and(
        eq(subjectGroupPlans.subjectGroupId, subjectGroups.id),
        eq(subjectGroupPlans.schoolUnitId, input.schoolUnitId),
        eq(subjectGroupPlans.academicYear, input.academicYear),
      ),
    )
    .where(
      and(eq(subjectGroups.schoolUnitId, input.schoolUnitId), eq(subjectGroups.status, 'ACTIVE')),
    )
    .limit(2);

  if (rows.length === 0) {
    return null;
  }

  if (rows.length > 1) {
    throw new Error('Active SchoolUnitMembership resolved to more than one active Subject Group.');
  }

  const row = rows[0];

  if (row === undefined) {
    return null;
  }

  return {
    subjectGroup: row.subjectGroup,
    academicYear: input.academicYear,
    plan: row.plan,
  };
}
