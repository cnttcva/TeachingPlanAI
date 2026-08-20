import { and, eq, isNull } from 'drizzle-orm';

import { educationPlans } from '../../schema/planning/education-plan.js';
import type { readEducationPlanById } from './read-education-plan.js';

type Database = Parameters<typeof readEducationPlanById>[0];

export interface DeleteEducationPlanInput {
  readonly id: string;
  readonly schoolUnitId: string;
  readonly ownerMembershipId: string;
}

export async function deleteDraftEducationPlan(
  database: Database,
  input: DeleteEducationPlanInput,
): Promise<boolean> {
  const [deleted] = await database
    .delete(educationPlans)
    .where(
      and(
        eq(educationPlans.id, input.id),
        eq(educationPlans.schoolUnitId, input.schoolUnitId),
        eq(educationPlans.ownerMembershipId, input.ownerMembershipId),
        eq(educationPlans.status, 'DRAFT'),
        isNull(educationPlans.previousPlanId),
      ),
    )
    .returning({
      id: educationPlans.id,
    });

  return deleted !== undefined;
}
