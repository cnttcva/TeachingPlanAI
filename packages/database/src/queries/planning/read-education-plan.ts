import { and, eq } from 'drizzle-orm';

import type { Database } from '../../client.js';
import { educationPlans, type EducationPlan } from '../../schema/planning/education-plan.js';

export async function readEducationPlanById(
  database: Database,
  input: {
    readonly id: string;
    readonly schoolUnitId: string;
    readonly ownerMembershipId: string;
  },
): Promise<EducationPlan | null> {
  const rows = await database
    .select()
    .from(educationPlans)
    .where(
      and(
        eq(educationPlans.id, input.id),
        eq(educationPlans.schoolUnitId, input.schoolUnitId),
        eq(educationPlans.ownerMembershipId, input.ownerMembershipId),
      ),
    )
    .limit(1);

  return rows[0] ?? null;
}
