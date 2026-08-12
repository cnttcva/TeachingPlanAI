import { and, asc, eq, isNull } from 'drizzle-orm';

import type { Database } from '../../client.js';
import { schoolUnitMemberships } from '../../schema/identity-access/school-unit-membership.js';
import { subjectGroupMemberships, subjectGroups } from '../../schema/organization/subject-group.js';
import { educationPlans } from '../../schema/planning/education-plan.js';
import {
  subjectGroupPlanResolutions,
  subjectGroupPlans,
  subjectGroupPlanSources,
} from '../../schema/planning/subject-group-plan.js';

export interface ReadSubjectGroupPlanAggregationInput {
  readonly schoolUnitId: string;
  readonly actorMembershipId: string;
  readonly subjectGroupPlanId: string;
}

export type ReadSubjectGroupPlanAggregationResult =
  | {
      readonly status: 'OK';
      readonly subjectGroupPlanId: string;
      readonly academicYear: string;
      readonly planStatus: 'DRAFT' | 'FINALIZED';
      readonly sources: readonly {
        readonly educationPlanId: string;
        readonly title: string;
        readonly subjectName: string;
        readonly gradeLevel: number;
        readonly sourceRevision: number;
        readonly sourceFinalizedAt: Date;
        readonly structuredContent: NonNullable<
          typeof educationPlans.$inferSelect.structuredContent
        >;
      }[];
      readonly resolutions: readonly {
        readonly subjectGroupPlanId: string;
        readonly subjectName: string;
        readonly gradeLevel: number;
        readonly selectedEducationPlanId: string;
        readonly selectedSourceRevision: number;
        readonly selectedSourceFinalizedAt: Date;
        readonly resolvedAt: Date;
        readonly revision: number;
      }[];
    }
  | {
      readonly status: 'FORBIDDEN';
    }
  | {
      readonly status: 'SOURCE_SNAPSHOT_MISMATCH';
      readonly educationPlanId: string;
    };

export async function readSubjectGroupPlanAggregation(
  database: Database,
  input: ReadSubjectGroupPlanAggregationInput,
): Promise<ReadSubjectGroupPlanAggregationResult> {
  const planRows = await database
    .select({
      id: subjectGroupPlans.id,
      academicYear: subjectGroupPlans.academicYear,
      planStatus: subjectGroupPlans.status,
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

  const sourceRows = await database
    .select({
      educationPlanId: subjectGroupPlanSources.educationPlanId,
      sourceRevision: subjectGroupPlanSources.sourceRevision,
      sourceFinalizedAt: subjectGroupPlanSources.sourceFinalizedAt,
      title: educationPlans.title,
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
    .orderBy(asc(subjectGroupPlanSources.createdAt), asc(subjectGroupPlanSources.educationPlanId));

  const sources: Array<
    Extract<ReadSubjectGroupPlanAggregationResult, { readonly status: 'OK' }>['sources'][number]
  > = [];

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

    sources.push({
      educationPlanId: row.educationPlanId,
      title: row.title,
      subjectName: row.subjectName,
      gradeLevel: row.gradeLevel,
      sourceRevision: row.sourceRevision,
      sourceFinalizedAt: row.sourceFinalizedAt,
      structuredContent,
    });
  }

  const resolutions = await database
    .select({
      subjectGroupPlanId: subjectGroupPlanResolutions.subjectGroupPlanId,
      subjectName: subjectGroupPlanResolutions.subjectName,
      gradeLevel: subjectGroupPlanResolutions.gradeLevel,
      selectedEducationPlanId: subjectGroupPlanResolutions.selectedEducationPlanId,
      selectedSourceRevision: subjectGroupPlanResolutions.selectedSourceRevision,
      selectedSourceFinalizedAt: subjectGroupPlanResolutions.selectedSourceFinalizedAt,
      resolvedAt: subjectGroupPlanResolutions.resolvedAt,
      revision: subjectGroupPlanResolutions.revision,
    })
    .from(subjectGroupPlanResolutions)
    .where(eq(subjectGroupPlanResolutions.subjectGroupPlanId, plan.id))
    .orderBy(
      asc(subjectGroupPlanResolutions.subjectName),
      asc(subjectGroupPlanResolutions.gradeLevel),
      asc(subjectGroupPlanResolutions.id),
    );

  return {
    status: 'OK',
    subjectGroupPlanId: plan.id,
    academicYear: plan.academicYear,
    planStatus: plan.planStatus,
    sources,
    resolutions,
  };
}
