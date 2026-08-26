import type { AuthenticatedPrincipal } from '../../authentication/application/authenticated-principal';
import type { EducationPlanDashboardRepository } from './education-plan-dashboard.repository-port';
import { EducationPlanDashboardService } from './education-plan-dashboard.service';

const principal: AuthenticatedPrincipal = {
  sessionId: '10000000-0000-4000-8000-000000000001',
  userId: '10000000-0000-4000-8000-000000000002',
  schoolUnitMembershipId: '10000000-0000-4000-8000-000000000003',
  schoolUnitId: '10000000-0000-4000-8000-000000000004',
};

describe('EducationPlanDashboardService', () => {
  it('reads the finalized plan count only inside the authenticated school scope', async () => {
    const countCurrentFinalizedBySchoolUnit = jest.fn().mockResolvedValue(7);

    const repository: EducationPlanDashboardRepository = {
      countCurrentFinalizedBySchoolUnit,
    };

    const service = new EducationPlanDashboardService(repository);

    await expect(service.readSummary(principal)).resolves.toEqual({
      finalizedEducationPlanCount: 7,
    });

    expect(countCurrentFinalizedBySchoolUnit).toHaveBeenCalledTimes(1);
    expect(countCurrentFinalizedBySchoolUnit).toHaveBeenCalledWith({
      schoolUnitId: principal.schoolUnitId,
    });
  });

  it('fails closed when the repository returns an invalid count', async () => {
    const repository: EducationPlanDashboardRepository = {
      countCurrentFinalizedBySchoolUnit: jest.fn().mockResolvedValue(-1),
    };

    const service = new EducationPlanDashboardService(repository);

    await expect(service.readSummary(principal)).rejects.toThrow(
      'Education Plan dashboard count is invalid.',
    );
  });
});
