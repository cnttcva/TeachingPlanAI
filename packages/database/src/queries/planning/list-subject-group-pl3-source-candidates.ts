import { and, asc, eq, isNotNull, isNull, sql } from 'drizzle-orm';

import type { Database } from '../../client.js';
import { schoolUnitMemberships } from '../../schema/identity-access/school-unit-membership.js';
import { users } from '../../schema/identity-access/user.js';
import { subjectGroupMemberships, subjectGroups } from '../../schema/organization/subject-group.js';
import { educationPlans } from '../../schema/planning/education-plan.js';

export interface ListSubjectGroupPl3SourceCandidatesInput {
  readonly schoolUnitId: string;
  readonly actorMembershipId: string;
  readonly subjectGroupId: string;
  readonly academicYear: string;
}

export interface SubjectGroupPl3SourceCandidateReadModel {
  readonly educationPlanId: string;
  readonly title: string;
  readonly academicYear: string;
  readonly subjectName: string;
  readonly gradeLevel: number;
  readonly teacherName: string;
  readonly sourceRevision: number;
  readonly sourceFinalizedAt: Date;
}

export async function listSubjectGroupPl3SourceCandidates(
  database: Database,
  input: ListSubjectGroupPl3SourceCandidatesInput,
): Promise<readonly SubjectGroupPl3SourceCandidateReadModel[] | null> {
  const accessibleGroupRows = await database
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
    .where(
      and(
        eq(subjectGroups.id, input.subjectGroupId),
        eq(subjectGroups.schoolUnitId, input.schoolUnitId),
        eq(subjectGroups.status, 'ACTIVE'),
      ),
    )
    .limit(1);

  if (accessibleGroupRows[0] === undefined) {
    return null;
  }

  const rows = await database
    .select({
      educationPlanId: educationPlans.id,
      title: educationPlans.title,
      academicYear: educationPlans.academicYear,
      subjectName: educationPlans.subjectName,
      gradeLevel: educationPlans.gradeLevel,
      teacherName: users.displayName,
      sourceRevision: educationPlans.revision,
      sourceFinalizedAt: educationPlans.finalizedAt,
    })
    .from(educationPlans)
    .innerJoin(
      subjectGroupMemberships,
      and(
        eq(subjectGroupMemberships.schoolUnitMembershipId, educationPlans.ownerMembershipId),
        eq(subjectGroupMemberships.subjectGroupId, input.subjectGroupId),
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
        eq(educationPlans.schoolUnitId, input.schoolUnitId),
        eq(educationPlans.academicYear, input.academicYear),
        eq(educationPlans.status, 'FINALIZED'),
        isNotNull(educationPlans.finalizedAt),
        isNotNull(educationPlans.structuredContent),
        sql`${educationPlans.structuredContent}->>'schemaVersion' = 'PL3/v1'`,
      ),
    )
    .orderBy(
      asc(educationPlans.subjectName),
      asc(educationPlans.gradeLevel),
      asc(users.displayName),
      asc(educationPlans.title),
      asc(educationPlans.id),
    );

  const supersededRows = await database
    .select({
      previousPlanId: educationPlans.previousPlanId,
    })
    .from(educationPlans)
    .where(
      and(
        eq(educationPlans.schoolUnitId, input.schoolUnitId),
        eq(educationPlans.academicYear, input.academicYear),
        eq(educationPlans.status, 'FINALIZED'),
        isNotNull(educationPlans.previousPlanId),
      ),
    );

  const supersededEducationPlanIds = new Set(
    supersededRows.flatMap((row) => (row.previousPlanId === null ? [] : [row.previousPlanId])),
  );

  return rows
    .filter((row) => !supersededEducationPlanIds.has(row.educationPlanId))
    .map((row) => {
      if (row.sourceFinalizedAt === null) {
        throw new Error('FINALIZED Education Plan source must have finalizedAt.');
      }

      return {
        educationPlanId: row.educationPlanId,
        title: row.title,
        academicYear: row.academicYear,
        subjectName: row.subjectName,
        gradeLevel: row.gradeLevel,
        teacherName: row.teacherName,
        sourceRevision: row.sourceRevision,
        sourceFinalizedAt: row.sourceFinalizedAt,
      };
    });
}
