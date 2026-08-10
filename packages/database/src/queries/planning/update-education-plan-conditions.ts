import { and, eq, sql } from 'drizzle-orm';

import type { Database } from '../../client.js';
import {
  educationPlans,
  type EducationPlan,
  type EducationPlanConditionsRecord,
} from '../../schema/planning/education-plan.js';

export interface UpdateEducationPlanConditionsInput {
  readonly id: string;
  readonly schoolUnitId: string;
  readonly ownerMembershipId: string;
  readonly conditions: EducationPlanConditionsRecord;
  readonly updatedAt: Date;
}

export async function updateEducationPlanConditions(
  database: Database,
  input: UpdateEducationPlanConditionsInput,
): Promise<EducationPlan | null> {
  const rows = await database
    .update(educationPlans)
    .set({
      conditions: input.conditions,
      revision: sql`${educationPlans.revision} + 1`,
      updatedAt: input.updatedAt,
    })
    .where(
      and(
        eq(educationPlans.id, input.id),
        eq(educationPlans.schoolUnitId, input.schoolUnitId),
        eq(educationPlans.ownerMembershipId, input.ownerMembershipId),
        eq(educationPlans.status, 'DRAFT'),
      ),
    )
    .returning();

  return rows[0] ?? null;
}
