import type {
  EducationPlanStructuredContentSnapshot,
  UpdateEducationPlanStructuredContentRequest,
} from '@teaching-plan-ai/contracts';
import { BadRequestException, NotFoundException } from '@nestjs/common';

import type { AuthenticatedPrincipal } from '../../authentication/application/authenticated-principal';
import type { EducationPlanService } from '../application/education-plan.service';
import {
  EducationPlanNotFoundError,
  EducationPlanValidationError,
} from '../application/education-plan.service';
import { EducationPlanController } from './education-plan.controller';

const planId = '11111111-1111-4111-8111-111111111111';

const principal = {
  sessionId: '22222222-2222-4222-8222-222222222222',
  userId: '33333333-3333-4333-8333-333333333333',
  schoolUnitMembershipId: '44444444-4444-4444-8444-444444444444',
  schoolUnitId: '55555555-5555-4555-8555-555555555555',
} as AuthenticatedPrincipal;

const structuredContent: UpdateEducationPlanStructuredContentRequest = {
  schemaVersion: 'PL3/v1',
  distribution: [],
  electiveTopics: [],
  otherDuties: [],
};

const snapshot: EducationPlanStructuredContentSnapshot = {
  educationPlanId: planId,
  planRevision: 2,
  planStatus: 'DRAFT',
  structuredContent,
};

function createHarness() {
  const getStructuredContent = jest.fn();
  const updateStructuredContent = jest.fn();

  const service = {
    getStructuredContent,
    updateStructuredContent,
  } as unknown as EducationPlanService;

  const controller = new EducationPlanController(service);

  const request = {
    authenticatedPrincipal: principal,
  } as Parameters<EducationPlanController['getStructuredContent']>[0];

  return {
    controller,
    request,
    getStructuredContent,
    updateStructuredContent,
  };
}

describe('EducationPlanController structured PL III content', () => {
  it('GET forwards only authenticated principal and plan id', async () => {
    const harness = createHarness();

    harness.getStructuredContent.mockResolvedValue(snapshot);

    await expect(harness.controller.getStructuredContent(harness.request, planId)).resolves.toEqual(
      snapshot,
    );

    expect(harness.getStructuredContent).toHaveBeenCalledWith(principal, planId);
  });

  it('PATCH forwards authenticated principal, plan id and PL III payload', async () => {
    const harness = createHarness();

    harness.updateStructuredContent.mockResolvedValue(snapshot);

    await expect(
      harness.controller.updateStructuredContent(harness.request, planId, structuredContent),
    ).resolves.toEqual(snapshot);

    expect(harness.updateStructuredContent).toHaveBeenCalledWith(
      principal,
      planId,
      structuredContent,
    );
  });

  it('maps structured-content validation failure to HTTP 400', async () => {
    const harness = createHarness();

    harness.updateStructuredContent.mockRejectedValue(new EducationPlanValidationError());

    try {
      await harness.controller.updateStructuredContent(harness.request, planId, structuredContent);

      throw new Error('Expected BadRequestException.');
    } catch (error: unknown) {
      expect(error).toBeInstanceOf(BadRequestException);

      const response = (error as BadRequestException).getResponse();

      expect(response).toEqual({
        code: 'EDUCATION_PLAN_REQUEST_INVALID',
        message: 'Thông tin Kế hoạch giáo dục chưa hợp lệ.',
      });
    }
  });

  it('maps missing or non-owned plan to HTTP 404', async () => {
    const harness = createHarness();

    harness.getStructuredContent.mockRejectedValue(new EducationPlanNotFoundError());

    try {
      await harness.controller.getStructuredContent(harness.request, planId);

      throw new Error('Expected NotFoundException.');
    } catch (error: unknown) {
      expect(error).toBeInstanceOf(NotFoundException);

      const response = (error as NotFoundException).getResponse();

      expect(response).toEqual({
        code: 'EDUCATION_PLAN_NOT_FOUND',
        message: 'Không tìm thấy Kế hoạch giáo dục.',
      });
    }
  });
});
