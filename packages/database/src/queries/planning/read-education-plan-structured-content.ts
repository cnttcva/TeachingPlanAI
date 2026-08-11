import { and, eq } from 'drizzle-orm';

import type { Database } from '../../client.js';
import {
  educationPlans,
  type EducationPlanStatus,
  type EducationPlanStructuredContentRecord,
} from '../../schema/planning/education-plan.js';

export interface ReadEducationPlanStructuredContentInput {
  readonly id: string;
  readonly schoolUnitId: string;
  readonly ownerMembershipId: string;
}

export interface DatabaseEducationPlanStructuredContentSnapshot {
  readonly educationPlanId: string;
  readonly planRevision: number;
  readonly planStatus: EducationPlanStatus;
  readonly structuredContent: EducationPlanStructuredContentRecord | null;
}

export async function readEducationPlanStructuredContent(
  database: Database,
  input: ReadEducationPlanStructuredContentInput,
): Promise<DatabaseEducationPlanStructuredContentSnapshot | null> {
  const rows = await database
    .select({
      educationPlanId: educationPlans.id,
      planRevision: educationPlans.revision,
      planStatus: educationPlans.status,
      structuredContent: educationPlans.structuredContent,
    })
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
