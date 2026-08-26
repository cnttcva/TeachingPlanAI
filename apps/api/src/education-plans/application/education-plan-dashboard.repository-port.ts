export interface EducationPlanDashboardRepository {
  countCurrentFinalizedBySchoolUnit(input: {
    readonly schoolUnitId: string;
  }): Promise<number>;
}
