import type { EducationPlan } from '@teaching-plan-ai/contracts';

export interface CreateEducationPlanRecord {
  readonly schoolUnitId: string;
  readonly ownerMembershipId: string;
  readonly title: string;
  readonly academicYear: string;
  readonly subjectName: string;
  readonly gradeLevel: number;
  readonly createdAt: Date;
}

export interface EducationPlanOwnerScope {
  readonly schoolUnitId: string;
  readonly ownerMembershipId: string;
}

export interface EducationPlanRepository {
  create(input: CreateEducationPlanRecord): Promise<EducationPlan>;

  listByOwner(scope: EducationPlanOwnerScope): Promise<readonly EducationPlan[]>;
}
