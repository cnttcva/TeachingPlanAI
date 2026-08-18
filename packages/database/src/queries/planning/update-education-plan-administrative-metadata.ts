import { and, eq, inArray } from 'drizzle-orm';

import type { Database } from '../../client.js';
import { educationPlans, type EducationPlan } from '../../schema/planning/education-plan.js';

export interface UpdateEducationPlanAdministrativeMetadataInput {
  readonly id: string;
  readonly schoolUnitId: string;
  readonly ownerMembershipId: string;
  readonly subjectGroupName: string | null;
  readonly signingPlace: string | null;
  readonly signingDate: string | null;
  readonly updatedAt: Date;
}

export async function updateEducationPlanAdministrativeMetadata(
  database: Database,
  input: UpdateEducationPlanAdministrativeMetadataInput,
): Promise<EducationPlan | null> {
  const canUpdateFinalized =
    input.subjectGroupName !== null &&
    input.signingPlace !== null &&
    input.signingDate !== null;

  const rows = await database
    .update(educationPlans)
    .set({
      subjectGroupName: input.subjectGroupName,
      signingPlace: input.signingPlace,
      signingDate: input.signingDate,
      updatedAt: input.updatedAt,
    })
    .where(
      and(
        eq(educationPlans.id, input.id),
        eq(educationPlans.schoolUnitId, input.schoolUnitId),
        eq(educationPlans.ownerMembershipId, input.ownerMembershipId),
        canUpdateFinalized
          ? inArray(educationPlans.status, ['DRAFT', 'FINALIZED'])
          : eq(educationPlans.status, 'DRAFT'),
      ),
    )
    .returning();

  return rows[0] ?? null;
}
