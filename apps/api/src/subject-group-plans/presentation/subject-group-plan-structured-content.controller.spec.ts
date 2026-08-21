import type {
  SubjectGroupPlanPl1RequirementSuggestionsSnapshot,
  SubjectGroupPlanStructuredContentSnapshot,
  UpdateSubjectGroupPlanStructuredContentRequest,
} from '@teaching-plan-ai/contracts';
import { BadRequestException, ConflictException, ForbiddenException } from '@nestjs/common';

import type { AuthenticatedPrincipal } from '../../authentication/application/authenticated-principal';
import type { SubjectGroupPlanService } from '../application/subject-group-plan.service';
import {
  SubjectGroupPlanConflictError,
  SubjectGroupPlanForbiddenError,
  SubjectGroupPlanValidationError,
} from '../application/subject-group-plan.service';
import { SubjectGroupPlanController } from './subject-group-plan.controller';

const principal: AuthenticatedPrincipal = {
  sessionId: '10000000-0000-4000-8000-000000000001',
  userId: '10000000-0000-4000-8000-000000000002',
  schoolUnitMembershipId: '10000000-0000-4000-8000-000000000003',
  schoolUnitId: '10000000-0000-4000-8000-000000000004',
};

const subjectGroupPlanId = '30000000-0000-4000-8000-000000000001';

const structuredContent: UpdateSubjectGroupPlanStructuredContentRequest = {
  schemaVersion: 'PL1/v1',
  documents: [],
};

const snapshot: SubjectGroupPlanStructuredContentSnapshot = {
  subjectGroupPlanId,
  planRevision: 2,
  planStatus: 'DRAFT',
  structuredContent,
};

const requirementSuggestionsSnapshot: SubjectGroupPlanPl1RequirementSuggestionsSnapshot = {
  subjectGroupPlanId,
  planRevision: 2,
  planStatus: 'DRAFT',
  documents: [],
  taxonomyDocuments: [],
};

function createHarness() {
  const getStructuredContent = jest.fn();
  const getPl1RequirementSuggestions = jest.fn();
  const updateStructuredContent = jest.fn();

  const service = {
    getStructuredContent,
    getPl1RequirementSuggestions,
    updateStructuredContent,
  } as unknown as SubjectGroupPlanService;

  const controller = new SubjectGroupPlanController(service);

  const request = {
    authenticatedPrincipal: principal,
  } as Parameters<SubjectGroupPlanController['getStructuredContent']>[0];

  return {
    controller,
    request,
    getStructuredContent,
    getPl1RequirementSuggestions,
    updateStructuredContent,
  };
}

describe('SubjectGroupPlanController PL1/v1 structured content', () => {
  it('GET forwards authenticated principal and plan id', async () => {
    const harness = createHarness();

    harness.getStructuredContent.mockResolvedValue(snapshot);

    await expect(
      harness.controller.getStructuredContent(harness.request, subjectGroupPlanId),
    ).resolves.toEqual(snapshot);

    expect(harness.getStructuredContent).toHaveBeenCalledWith(principal, subjectGroupPlanId);
  });

  it('PATCH forwards authenticated scope and payload', async () => {
    const harness = createHarness();

    harness.updateStructuredContent.mockResolvedValue(snapshot);

    await expect(
      harness.controller.updateStructuredContent(
        harness.request,
        subjectGroupPlanId,
        structuredContent,
      ),
    ).resolves.toEqual(snapshot);

    expect(harness.updateStructuredContent).toHaveBeenCalledWith(
      principal,
      subjectGroupPlanId,
      structuredContent,
    );
  });

  it('maps validation failure to HTTP 400', async () => {
    const harness = createHarness();

    harness.updateStructuredContent.mockRejectedValue(new SubjectGroupPlanValidationError());

    await expect(
      harness.controller.updateStructuredContent(
        harness.request,
        subjectGroupPlanId,
        structuredContent,
      ),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('maps forbidden access to HTTP 403', async () => {
    const harness = createHarness();

    harness.getStructuredContent.mockRejectedValue(new SubjectGroupPlanForbiddenError());

    await expect(
      harness.controller.getStructuredContent(harness.request, subjectGroupPlanId),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('maps FINALIZED update refusal to HTTP 409', async () => {
    const harness = createHarness();

    harness.updateStructuredContent.mockRejectedValue(
      new SubjectGroupPlanConflictError('PLAN_NOT_DRAFT'),
    );

    await expect(
      harness.controller.updateStructuredContent(
        harness.request,
        subjectGroupPlanId,
        structuredContent,
      ),
    ).rejects.toBeInstanceOf(ConflictException);
  });
  it('returns PL I requirement suggestions through the authenticated service', async () => {
    const harness = createHarness();

    harness.getPl1RequirementSuggestions.mockResolvedValue(requirementSuggestionsSnapshot);

    await expect(
      harness.controller.getPl1RequirementSuggestions(
        harness.request,
        subjectGroupPlanId,
        structuredContent,
      ),
    ).resolves.toEqual(requirementSuggestionsSnapshot);

    expect(harness.getPl1RequirementSuggestions).toHaveBeenCalledWith(
      principal,
      subjectGroupPlanId,
      structuredContent,
    );
  });

  it('maps PL I requirement suggestion validation failure to HTTP 400', async () => {
    const harness = createHarness();

    harness.getPl1RequirementSuggestions.mockRejectedValue(new SubjectGroupPlanValidationError());

    await expect(
      harness.controller.getPl1RequirementSuggestions(
        harness.request,
        subjectGroupPlanId,
        structuredContent,
      ),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('maps PL I requirement suggestion forbidden access to HTTP 403', async () => {
    const harness = createHarness();

    harness.getPl1RequirementSuggestions.mockRejectedValue(new SubjectGroupPlanForbiddenError());

    await expect(
      harness.controller.getPl1RequirementSuggestions(
        harness.request,
        subjectGroupPlanId,
        structuredContent,
      ),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });
});
