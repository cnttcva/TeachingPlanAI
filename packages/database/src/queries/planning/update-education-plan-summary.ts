import { and, eq, sql } from 'drizzle-orm';

import {
  educationPlans,
  type EducationPlan,
} from '../../schema/planning/education-plan.js';
import type { readEducationPlanById } from './read-education-plan.js';

type Database = Parameters<typeof readEducationPlanById>[0];

export interface UpdateEducationPlanSummaryInput {
  readonly id: string;
  readonly schoolUnitId: string;
  readonly ownerMembershipId: string;
  readonly title: string;
  readonly academicYear: string;
  readonly subjectName: string;
  readonly gradeLevel: number;
  readonly updatedAt: Date;
}

export async function updateEducationPlanSummary(
  database: Database,
  input: UpdateEducationPlanSummaryInput,
): Promise<EducationPlan | null> {
  const [updated] = await database
    .update(educationPlans)
    .set({
      title: input.title,
      academicYear: input.academicYear,
      subjectName: input.subjectName,
      gradeLevel: input.gradeLevel,
      revision: sql<number>`
        case
          when ${educationPlans.subjectName} <> ${input.subjectName}
            or ${educationPlans.gradeLevel} <> ${input.gradeLevel}
          then ${educationPlans.revision} + 1
          else ${educationPlans.revision}
        end
      `,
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

  return updated ?? null;
}