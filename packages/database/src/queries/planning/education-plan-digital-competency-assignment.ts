import { and, asc, eq } from 'drizzle-orm';

import type { Database } from '../../client.js';
import {
  digitalCompetencyComponents,
  digitalCompetencyFrameworkVersions,
  digitalCompetencyIndicatorVersions,
} from '../../schema/digital-competency/catalog.js';
import {
  educationPlanDigitalCompetencyAssignments,
  type EducationPlanDigitalCompetencyAssignmentRecord,
} from '../../schema/planning/education-plan-digital-competency-assignment.js';
import { educationPlans } from '../../schema/planning/education-plan.js';

export interface EducationPlanDigitalCompetencyAssignmentOwnerScope {
  readonly educationPlanId: string;
  readonly schoolUnitId: string;
  readonly ownerMembershipId: string;
}

export interface ListActiveEducationPlanDigitalCompetencyAssignmentsResult {
  readonly planRevision: number;
  readonly assignmentPlanRevision: number;
  readonly assignments: readonly EducationPlanDigitalCompetencyAssignmentRecord[];
}

export function resolveEducationPlanDigitalCompetencyAssignmentPlanRevision(
  status: 'DRAFT' | 'FINALIZED',
  planRevision: number,
): number {
  if (!Number.isSafeInteger(planRevision) || planRevision < 1) {
    throw new Error('Education Plan revision must be a positive safe integer.');
  }

  if (status === 'FINALIZED') {
    if (planRevision < 2) {
      throw new Error('FINALIZED Education Plan revision cannot precede its decision revision.');
    }

    return planRevision - 1;
  }

  return planRevision;
}

export async function listActiveEducationPlanDigitalCompetencyAssignments(
  database: Database,
  input: EducationPlanDigitalCompetencyAssignmentOwnerScope,
): Promise<ListActiveEducationPlanDigitalCompetencyAssignmentsResult | null> {
  const planRows = await database
    .select({
      id: educationPlans.id,
      status: educationPlans.status,
      revision: educationPlans.revision,
    })
    .from(educationPlans)
    .where(
      and(
        eq(educationPlans.id, input.educationPlanId),
        eq(educationPlans.schoolUnitId, input.schoolUnitId),
        eq(educationPlans.ownerMembershipId, input.ownerMembershipId),
      ),
    )
    .limit(1);

  const plan = planRows[0];

  if (plan === undefined) {
    return null;
  }

  const assignmentPlanRevision =
    resolveEducationPlanDigitalCompetencyAssignmentPlanRevision(
      plan.status,
      plan.revision,
    );

  const assignments = await database
    .select()
    .from(educationPlanDigitalCompetencyAssignments)
    .where(
      and(
        eq(educationPlanDigitalCompetencyAssignments.schoolUnitId, input.schoolUnitId),
        eq(educationPlanDigitalCompetencyAssignments.educationPlanId, input.educationPlanId),
        eq(
          educationPlanDigitalCompetencyAssignments.planRevision,
          assignmentPlanRevision,
        ),
        eq(educationPlanDigitalCompetencyAssignments.state, 'ACTIVE'),
      ),
    )
    .orderBy(
      asc(educationPlanDigitalCompetencyAssignments.distributionIndex),
      asc(educationPlanDigitalCompetencyAssignments.componentCodeSnapshot),
      asc(educationPlanDigitalCompetencyAssignments.id),
    );

  return {
    planRevision: plan.revision,
    assignmentPlanRevision,
    assignments,
  };
}

export interface ResolveActiveDigitalCompetencyComponentInput {
  readonly digitalCompetencyComponentId: string;
  readonly frameworkVersion: string;
  readonly gradeBand: '6-7' | '8-9';
  readonly proficiencyLevel: 'TC1' | 'TC2';
}

export interface ResolvedActiveDigitalCompetencyComponent {
  readonly id: string;
  readonly frameworkVersionId: string;
  readonly frameworkVersion: string;
  readonly componentCode: string;
  readonly componentName: string;
}

export async function resolveActiveDigitalCompetencyComponent(
  database: Database,
  input: ResolveActiveDigitalCompetencyComponentInput,
): Promise<ResolvedActiveDigitalCompetencyComponent | null> {
  const rows = await database
    .select({
      id: digitalCompetencyComponents.id,
      frameworkVersionId: digitalCompetencyComponents.frameworkVersionId,
      frameworkVersion: digitalCompetencyFrameworkVersions.version,
      componentCode: digitalCompetencyComponents.code,
      componentName: digitalCompetencyComponents.name,
    })
    .from(digitalCompetencyComponents)
    .innerJoin(
      digitalCompetencyFrameworkVersions,
      and(
        eq(
          digitalCompetencyFrameworkVersions.id,
          digitalCompetencyComponents.frameworkVersionId,
        ),
        eq(digitalCompetencyFrameworkVersions.status, 'ACTIVE'),
        eq(digitalCompetencyFrameworkVersions.version, input.frameworkVersion),
      ),
    )
    .innerJoin(
      digitalCompetencyIndicatorVersions,
      and(
        eq(
          digitalCompetencyIndicatorVersions.frameworkVersionId,
          digitalCompetencyFrameworkVersions.id,
        ),
        eq(
          digitalCompetencyIndicatorVersions.componentId,
          digitalCompetencyComponents.id,
        ),
        eq(digitalCompetencyIndicatorVersions.gradeBand, input.gradeBand),
        eq(digitalCompetencyIndicatorVersions.proficiencyLevel, input.proficiencyLevel),
      ),
    )
    .where(eq(digitalCompetencyComponents.id, input.digitalCompetencyComponentId))
    .limit(1);

  return rows[0] ?? null;
}
