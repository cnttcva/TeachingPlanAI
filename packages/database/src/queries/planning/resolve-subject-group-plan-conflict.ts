import { and, asc, eq, isNull, sql } from 'drizzle-orm';

import type { Database } from '../../client.js';
import { schoolUnitMemberships } from '../../schema/identity-access/school-unit-membership.js';
import { subjectGroupMemberships, subjectGroups } from '../../schema/organization/subject-group.js';
import { educationPlans } from '../../schema/planning/education-plan.js';
import {
  subjectGroupPlanResolutions,
  subjectGroupPlans,
  subjectGroupPlanSources,
  type SubjectGroupPlanResolutionRecord,
} from '../../schema/planning/subject-group-plan.js';

export interface ResolveSubjectGroupPlanConflictInput {
  readonly schoolUnitId: string;
  readonly actorMembershipId: string;
  readonly subjectGroupPlanId: string;
  readonly subjectName: string;
  readonly gradeLevel: number;
  readonly selectedEducationPlanId: string;
}

export type ResolveSubjectGroupPlanConflictResult =
  | {
      readonly status: 'RESOLVED';
      readonly resolution: SubjectGroupPlanResolutionRecord;
    }
  | {
      readonly status: 'FORBIDDEN';
    }
  | {
      readonly status: 'PLAN_NOT_DRAFT';
    }
  | {
      readonly status: 'GROUP_NOT_CONFLICT';
    }
  | {
      readonly status: 'SELECTED_SOURCE_NOT_IN_GROUP';
    }
  | {
      readonly status: 'SOURCE_SNAPSHOT_MISMATCH';
      readonly educationPlanId: string;
    };

export function createPl1RelevantFingerprint(
  content: NonNullable<typeof educationPlans.$inferSelect.structuredContent>,
): string {
  return JSON.stringify([
    content.distribution.map((item) => [item.lessonName, item.periods]),
    content.electiveTopics.map((item) => [item.topicName, item.periods]),
  ]);
}

export async function resolveSubjectGroupPlanConflict(
  database: Database,
  input: ResolveSubjectGroupPlanConflictInput,
): Promise<ResolveSubjectGroupPlanConflictResult> {
  return await database.transaction(async (transaction) => {
    const planRows = await transaction
      .select({
        id: subjectGroupPlans.id,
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
        educationPlanId: subjectGroupPlanSources.educationPlanId,
        sourceRevision: subjectGroupPlanSources.sourceRevision,
        sourceFinalizedAt: subjectGroupPlanSources.sourceFinalizedAt,
        subjectName: educationPlans.subjectName,
        gradeLevel: educationPlans.gradeLevel,
        currentSchoolUnitId: educationPlans.schoolUnitId,
        currentAcademicYear: educationPlans.academicYear,
        currentRevision: educationPlans.revision,
        currentStatus: educationPlans.status,
        currentFinalizedAt: educationPlans.finalizedAt,
        structuredContent: educationPlans.structuredContent,
      })
      .from(subjectGroupPlanSources)
      .innerJoin(educationPlans, eq(educationPlans.id, subjectGroupPlanSources.educationPlanId))
      .where(eq(subjectGroupPlanSources.subjectGroupPlanId, plan.id))
      .orderBy(
        asc(subjectGroupPlanSources.createdAt),
        asc(subjectGroupPlanSources.educationPlanId),
      );

    const validatedSources: Array<{
      readonly educationPlanId: string;
      readonly sourceRevision: number;
      readonly sourceFinalizedAt: Date;
      readonly subjectName: string;
      readonly gradeLevel: number;
      readonly structuredContent: NonNullable<typeof educationPlans.$inferSelect.structuredContent>;
    }> = [];

    for (const row of sourceRows) {
      const currentFinalizedAt = row.currentFinalizedAt;

      const structuredContent = row.structuredContent;

      if (
        row.currentSchoolUnitId !== input.schoolUnitId ||
        row.currentAcademicYear !== plan.academicYear ||
        row.currentStatus !== 'FINALIZED' ||
        row.currentRevision !== row.sourceRevision ||
        currentFinalizedAt === null ||
        currentFinalizedAt.getTime() !== row.sourceFinalizedAt.getTime() ||
        structuredContent === null ||
        structuredContent.schemaVersion !== 'PL3/v1'
      ) {
        return {
          status: 'SOURCE_SNAPSHOT_MISMATCH',
          educationPlanId: row.educationPlanId,
        };
      }

      validatedSources.push({
        educationPlanId: row.educationPlanId,
        sourceRevision: row.sourceRevision,
        sourceFinalizedAt: row.sourceFinalizedAt,
        subjectName: row.subjectName,
        gradeLevel: row.gradeLevel,
        structuredContent,
      });
    }

    const groupSources = validatedSources.filter(
      (source) =>
        source.subjectName === input.subjectName && source.gradeLevel === input.gradeLevel,
    );

    if (groupSources.length < 2) {
      return {
        status: 'GROUP_NOT_CONFLICT',
      };
    }

    const fingerprints = new Set(
      groupSources.map((source) => createPl1RelevantFingerprint(source.structuredContent)),
    );

    if (fingerprints.size <= 1) {
      return {
        status: 'GROUP_NOT_CONFLICT',
      };
    }

    const selectedSource = groupSources.find(
      (source) => source.educationPlanId === input.selectedEducationPlanId,
    );

    if (selectedSource === undefined) {
      return {
        status: 'SELECTED_SOURCE_NOT_IN_GROUP',
      };
    }

    const resolutionRows = await transaction
      .insert(subjectGroupPlanResolutions)
      .values({
        subjectGroupPlanId: plan.id,
        subjectName: input.subjectName,
        gradeLevel: input.gradeLevel,
        selectedEducationPlanId: selectedSource.educationPlanId,
        selectedSourceRevision: selectedSource.sourceRevision,
        selectedSourceFinalizedAt: selectedSource.sourceFinalizedAt,
        resolvedByMembershipId: input.actorMembershipId,
      })
      .onConflictDoUpdate({
        target: [
          subjectGroupPlanResolutions.subjectGroupPlanId,
          subjectGroupPlanResolutions.subjectName,
          subjectGroupPlanResolutions.gradeLevel,
        ],
        set: {
          selectedEducationPlanId: selectedSource.educationPlanId,
          selectedSourceRevision: selectedSource.sourceRevision,
          selectedSourceFinalizedAt: selectedSource.sourceFinalizedAt,
          resolvedByMembershipId: input.actorMembershipId,
          resolvedAt: sql`now()`,
          revision: sql`${subjectGroupPlanResolutions.revision} + 1`,
          updatedAt: sql`now()`,
        },
      })
      .returning();

    const resolution = resolutionRows[0];

    if (resolution === undefined) {
      throw new Error('Conflict resolution upsert did not return a row.');
    }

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
      throw new Error(
        'DRAFT Subject Group Plan changed while its conflict resolution was updated.',
      );
    }

    return {
      status: 'RESOLVED',
      resolution,
    };
  });
}
