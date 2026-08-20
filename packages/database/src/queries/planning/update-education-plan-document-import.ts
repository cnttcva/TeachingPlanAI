import { and, eq, isNull, sql } from 'drizzle-orm';

import type { Database } from '../../client.js';
import {
  educationPlans,
  type EducationPlan,
  type EducationPlanStructuredContentRecord,
} from '../../schema/planning/education-plan.js';

export interface UpdateEducationPlanDocumentImportInput {
  readonly id: string;
  readonly schoolUnitId: string;
  readonly ownerMembershipId: string;
  readonly contentText: string;
  readonly structuredContent: EducationPlanStructuredContentRecord | null;
  readonly updatedAt: Date;
}

export async function updateEducationPlanDocumentImport(
  database: Database,
  input: UpdateEducationPlanDocumentImportInput,
): Promise<EducationPlan | null> {
  const rows = await database
    .update(educationPlans)
    .set({
      contentText: input.contentText,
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
        isNull(educationPlans.contentText),
        isNull(educationPlans.structuredContent),
      ),
    )
    .returning();

  return rows[0] ?? null;
}
