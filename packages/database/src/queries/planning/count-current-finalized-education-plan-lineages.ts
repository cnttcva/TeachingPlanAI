import { and, eq } from 'drizzle-orm';

import type { Database } from '../../client.js';
import { educationPlans } from '../../schema/planning/education-plan.js';

export interface FinalizedEducationPlanLineageRow {
  readonly id: string;
  readonly previousPlanId: string | null;
}

export function countCurrentFinalizedEducationPlanLineages(
  rows: readonly FinalizedEducationPlanLineageRow[],
): number {
  const supersededFinalizedPlanIds = new Set<string>();

  for (const row of rows) {
    if (row.previousPlanId !== null) {
      supersededFinalizedPlanIds.add(row.previousPlanId);
    }
  }

  let currentCount = 0;

  for (const row of rows) {
    if (!supersededFinalizedPlanIds.has(row.id)) {
      currentCount += 1;
    }
  }

  return currentCount;
}

export async function countCurrentFinalizedEducationPlanLineagesBySchoolUnit(
  database: Database,
  input: {
    readonly schoolUnitId: string;
  },
): Promise<number> {
  const rows = await database
    .select({
      id: educationPlans.id,
      previousPlanId: educationPlans.previousPlanId,
    })
    .from(educationPlans)
    .where(
      and(
        eq(educationPlans.schoolUnitId, input.schoolUnitId),
        eq(educationPlans.status, 'FINALIZED'),
      ),
    );

  return countCurrentFinalizedEducationPlanLineages(rows);
}
