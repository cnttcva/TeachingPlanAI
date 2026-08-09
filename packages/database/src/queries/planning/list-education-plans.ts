import { and, desc, eq } from 'drizzle-orm';

import type { Database } from '../../client.js';
import { educationPlans, type EducationPlan } from '../../schema/planning/education-plan.js';

export async function listEducationPlansByOwner(
  database: Database,
  input: {
    readonly schoolUnitId: string;
    readonly ownerMembershipId: string;
  },
): Promise<readonly EducationPlan[]> {
  return await database
    .select()
    .from(educationPlans)
    .where(
      and(
        eq(educationPlans.schoolUnitId, input.schoolUnitId),
        eq(educationPlans.ownerMembershipId, input.ownerMembershipId),
      ),
    )
    .orderBy(desc(educationPlans.updatedAt), desc(educationPlans.createdAt));
}
