import { and, eq, sql } from 'drizzle-orm';

import type { Database } from '../../client.js';
import {
  educationPlans,
  type EducationPlanStatus,
  type EducationPlanStructuredContentRecord,
} from '../../schema/planning/education-plan.js';

export interface UpdateEducationPlanStructuredContentInput {
  readonly id: string;
  readonly schoolUnitId: string;
  readonly ownerMembershipId: string;
  readonly structuredContent: EducationPlanStructuredContentRecord;
  readonly updatedAt: Date;
}

export interface DatabaseUpdatedEducationPlanStructuredContentSnapshot {
  readonly educationPlanId: string;
  readonly planRevision: number;
  readonly planStatus: EducationPlanStatus;
  readonly structuredContent: EducationPlanStructuredContentRecord | null;
}

export async function updateEducationPlanStructuredContent(
  database: Database,
  input: UpdateEducationPlanStructuredContentInput,
): Promise<DatabaseUpdatedEducationPlanStructuredContentSnapshot | null> {
  const rows = await database
    .update(educationPlans)
    .set({
      structuredContent: input.structuredContent,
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
    .returning({
      educationPlanId: educationPlans.id,
      planRevision: educationPlans.revision,
      planStatus: educationPlans.status,
      structuredContent: educationPlans.structuredContent,
    });

  return rows[0] ?? null;
}
