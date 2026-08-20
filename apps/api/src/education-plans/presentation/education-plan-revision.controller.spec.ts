import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';

import type { AuthenticatedPrincipal } from '../../authentication/application/authenticated-principal';
import {
  EducationPlanRevisionConflictError,
  EducationPlanRevisionForbiddenError,
  EducationPlanRevisionNotFoundError,
  type EducationPlanRevisionService,
  EducationPlanRevisionValidationError,
} from '../application/education-plan-revision.service';
import { EducationPlanRevisionController } from './education-plan-revision.controller';

const principal: AuthenticatedPrincipal = {
  sessionId: '10000000-0000-4000-8000-000000000001',
  userId: '10000000-0000-4000-8000-000000000002',
  schoolUnitMembershipId: '10000000-0000-4000-8000-000000000003',
  schoolUnitId: '10000000-0000-4000-8000-000000000004',
};

function createHarness() {
  const service = {
    createRequest: jest.fn(),
    listOwnRequests: jest.fn(),
    listPendingRequests: jest.fn(),
    decide: jest.fn(),
  } as unknown as EducationPlanRevisionService;

  return {
    service,
    controller: new EducationPlanRevisionController(service),
    request: {
      authenticatedPrincipal: principal,
    } as never,
  };
}

describe('EducationPlanRevisionController', () => {
  it('maps validation errors to 400', async () => {
    const harness = createHarness();

    jest.mocked(harness.service.createRequest).mockRejectedValue(
      new EducationPlanRevisionValidationError(),
    );

    await expect(
      harness.controller.createRequest(
        harness.request,
        'not-a-uuid',
        { reason: '' },
      ),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('maps authorization errors to 403', async () => {
    const harness = createHarness();

    jest.mocked(harness.service.listPendingRequests).mockRejectedValue(
      new EducationPlanRevisionForbiddenError(),
    );

    await expect(
      harness.controller.listPendingRequests(harness.request),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('maps missing revision resources to 404', async () => {
    const harness = createHarness();

    jest.mocked(harness.service.listOwnRequests).mockRejectedValue(
      new EducationPlanRevisionNotFoundError(),
    );

    await expect(
      harness.controller.listOwnRequests(
        harness.request,
        '20000000-0000-4000-8000-000000000001',
      ),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('maps deterministic workflow conflicts to 409', async () => {
    const harness = createHarness();

    jest.mocked(harness.service.decide).mockRejectedValue(
      new EducationPlanRevisionConflictError('REQUEST_NOT_PENDING'),
    );

    await expect(
      harness.controller.decide(
        harness.request,
        '30000000-0000-4000-8000-000000000001',
        { action: 'APPROVE' },
      ),
    ).rejects.toBeInstanceOf(ConflictException);
  });
});
