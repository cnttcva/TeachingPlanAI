import { and, eq, sql } from 'drizzle-orm';

import type { Database } from '../../client.js';
import { educationPlans, type EducationPlan } from '../../schema/planning/education-plan.js';

export interface UpdateEducationPlanContentInput {
  readonly id: string;
  readonly schoolUnitId: string;
  readonly ownerMembershipId: string;
  readonly contentText: string;
  readonly updatedAt: Date;
}

export async function updateEducationPlanContent(
  database: Database,
  input: UpdateEducationPlanContentInput,
): Promise<EducationPlan | null> {
  const rows = await database
    .update(educationPlans)
    .set({
      contentText: input.contentText,
      structuredContent: null,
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
