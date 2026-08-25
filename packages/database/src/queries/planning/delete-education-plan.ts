import { and, eq, isNull } from 'drizzle-orm';

import { educationPlanDigitalCompetencyAssignments } from '../../schema/planning/education-plan-digital-competency-assignment.js';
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
  return await database.transaction(async (transaction) => {
    const planRows = await transaction
      .select({
        id: educationPlans.id,
      })
      .from(educationPlans)
      .where(
        and(
          eq(educationPlans.id, input.id),
          eq(educationPlans.schoolUnitId, input.schoolUnitId),
          eq(educationPlans.ownerMembershipId, input.ownerMembershipId),
          eq(educationPlans.status, 'DRAFT'),
          isNull(educationPlans.previousPlanId),
        ),
      )
      .limit(1)
      .for('update');

    const plan = planRows[0];

    if (plan === undefined) {
      return false;
    }

    await transaction
      .delete(educationPlanDigitalCompetencyAssignments)
      .where(
        and(
          eq(educationPlanDigitalCompetencyAssignments.schoolUnitId, input.schoolUnitId),
          eq(educationPlanDigitalCompetencyAssignments.educationPlanId, plan.id),
        ),
      );

    const [deleted] = await transaction
      .delete(educationPlans)
      .where(
        and(
          eq(educationPlans.id, plan.id),
          eq(educationPlans.schoolUnitId, input.schoolUnitId),
          eq(educationPlans.ownerMembershipId, input.ownerMembershipId),
          eq(educationPlans.status, 'DRAFT'),
          isNull(educationPlans.previousPlanId),
        ),
      )
      .returning({
        id: educationPlans.id,
      });

    if (deleted === undefined) {
      throw new Error(
        'Eligible standalone DRAFT changed while its delete transaction held the row lock.',
      );
    }

    return true;
  });
}
