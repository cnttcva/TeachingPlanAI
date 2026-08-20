import type { Database } from '../../client.js';
import { educationPlans, type EducationPlan } from '../../schema/planning/education-plan.js';

export interface CreateEducationPlanInput {
  readonly schoolUnitId: string;
  readonly ownerMembershipId: string;
  readonly title: string;
  readonly academicYear: string;
  readonly subjectName: string;
  readonly gradeLevel: number;
  readonly createdAt: Date;
}

export async function createEducationPlan(
  database: Database,
  input: CreateEducationPlanInput,
): Promise<EducationPlan> {
  const rows = await database
    .insert(educationPlans)
    .values({
      schoolUnitId: input.schoolUnitId,
      ownerMembershipId: input.ownerMembershipId,
      previousPlanId: null,
      planVersion: 1,
      title: input.title,
      academicYear: input.academicYear,
      subjectName: input.subjectName,
      gradeLevel: input.gradeLevel,
      status: 'DRAFT',
      finalizedAt: null,
      revision: 1,
      createdAt: input.createdAt,
      updatedAt: input.createdAt,
    })
    .returning();

  const educationPlan = rows[0];

  if (educationPlan === undefined) {
    throw new Error('Education Plan insert did not return a persisted row.');
  }

  return educationPlan;
}
