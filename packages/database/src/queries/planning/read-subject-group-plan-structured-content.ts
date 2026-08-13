import { and, eq, isNull } from 'drizzle-orm';

import type { Database } from '../../client.js';
import { schoolUnitMemberships } from '../../schema/identity-access/school-unit-membership.js';
import { subjectGroupMemberships, subjectGroups } from '../../schema/organization/subject-group.js';
import {
  subjectGroupPlans,
  type SubjectGroupPlanStatus,
  type SubjectGroupPlanStructuredContentRecord,
} from '../../schema/planning/subject-group-plan.js';

export interface ReadSubjectGroupPlanStructuredContentInput {
  readonly schoolUnitId: string;
  readonly actorMembershipId: string;
  readonly subjectGroupPlanId: string;
}

export interface DatabaseSubjectGroupPlanStructuredContentSnapshot {
  readonly subjectGroupPlanId: string;
  readonly planRevision: number;
  readonly planStatus: SubjectGroupPlanStatus;
  readonly structuredContent: SubjectGroupPlanStructuredContentRecord | null;
}

export async function readSubjectGroupPlanStructuredContent(
  database: Database,
  input: ReadSubjectGroupPlanStructuredContentInput,
): Promise<DatabaseSubjectGroupPlanStructuredContentSnapshot | null> {
  const rows = await database
    .select({
      subjectGroupPlanId: subjectGroupPlans.id,
      planRevision: subjectGroupPlans.revision,
      planStatus: subjectGroupPlans.status,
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

  return rows[0] ?? null;
}