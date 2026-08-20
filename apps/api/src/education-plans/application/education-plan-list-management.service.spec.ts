import type { EducationPlan } from '@teaching-plan-ai/contracts';

import type { AuthenticatedPrincipal } from '../../authentication/application/authenticated-principal';
import type { EducationPlanDocumentTextExtractor } from './document-text-extractor-port';
import { EducationPlanNotFoundError, EducationPlanService } from './education-plan.service';
import type { EducationPlanRepository } from './education-plan.repository-port';

const principal: AuthenticatedPrincipal = {
  sessionId: '10000000-0000-4000-8000-000000000001',
  userId: '10000000-0000-4000-8000-000000000002',
  schoolUnitMembershipId: '10000000-0000-4000-8000-000000000003',
  schoolUnitId: '10000000-0000-4000-8000-000000000004',
};

const planId = '20000000-0000-4000-8000-000000000001';

const now = new Date('2026-08-12T07:30:00.000Z');

const plan: EducationPlan = {
  id: planId,
  title: 'Kế hoạch Tin học 7',
  academicYear: '2026-2027',
  subjectName: 'Tin học',
  gradeLevel: 7,
  status: 'DRAFT',
  previousPlanId: null,
  planVersion: 1,
  revision: 3,
  createdAt: '2026-08-12T07:00:00.000Z',
  updatedAt: now.toISOString(),
  finalizedAt: null,
};

function createRepository(): EducationPlanRepository {
  return {
    create: jest.fn(),
    listByOwner: jest.fn(),
    readById: jest.fn(),
    updateContent: jest.fn(),
    updateConditions: jest.fn(),
    readStructuredContent: jest.fn(),
    updateStructuredContent: jest.fn(),
    updateImportedDocument: jest.fn(),
    updateSummary: jest.fn(),
    deleteDraft: jest.fn(),
  };
}

function createExtractor(): EducationPlanDocumentTextExtractor {
  return {
    extract: jest.fn(),
  };
}

describe('EducationPlanService list management', () => {
  it('updates DRAFT summary inside the authenticated owner scope', async () => {
    const repository = createRepository();

    const updateSummary = repository.updateSummary as jest.MockedFunction<
      EducationPlanRepository['updateSummary']
    >;

    updateSummary.mockResolvedValue(plan);

    const service = new EducationPlanService(repository, createExtractor(), () => now);

    await expect(
      service.updateSummary(principal, planId, {
        title: 'Kế hoạch Tin học 7',
        academicYear: '2026-2027',
        subjectName: 'Tin học',
        gradeLevel: 7,
      }),
    ).resolves.toEqual(plan);

    expect(updateSummary).toHaveBeenCalledWith({
      schoolUnitId: principal.schoolUnitId,
      ownerMembershipId: principal.schoolUnitMembershipId,
      id: planId,
      title: 'Kế hoạch Tin học 7',
      academicYear: '2026-2027',
      subjectName: 'Tin học',
      gradeLevel: 7,
      updatedAt: now,
    });
  });

  it('deletes through the authenticated owner-scoped DRAFT operation', async () => {
    const repository = createRepository();

    const deleteDraft = repository.deleteDraft as jest.MockedFunction<
      EducationPlanRepository['deleteDraft']
    >;

    deleteDraft.mockResolvedValue(true);

    const service = new EducationPlanService(repository, createExtractor(), () => now);

    await expect(service.deleteDraft(principal, planId)).resolves.toBeUndefined();

    expect(deleteDraft).toHaveBeenCalledWith({
      schoolUnitId: principal.schoolUnitId,
      ownerMembershipId: principal.schoolUnitMembershipId,
      id: planId,
    });
  });

  it('maps a DRAFT-only summary refusal to not found', async () => {
    const repository = createRepository();

    const updateSummary = repository.updateSummary as jest.MockedFunction<
      EducationPlanRepository['updateSummary']
    >;

    updateSummary.mockResolvedValue(null);

    const service = new EducationPlanService(repository, createExtractor(), () => now);

    await expect(
      service.updateSummary(principal, planId, {
        title: 'Kế hoạch Tin học 7',
        academicYear: '2026-2027',
        subjectName: 'Tin học',
        gradeLevel: 7,
      }),
    ).rejects.toBeInstanceOf(EducationPlanNotFoundError);
  });

  it('maps a DRAFT-only delete refusal to not found', async () => {
    const repository = createRepository();

    const deleteDraft = repository.deleteDraft as jest.MockedFunction<
      EducationPlanRepository['deleteDraft']
    >;

    deleteDraft.mockResolvedValue(false);

    const service = new EducationPlanService(repository, createExtractor(), () => now);

    await expect(service.deleteDraft(principal, planId)).rejects.toBeInstanceOf(
      EducationPlanNotFoundError,
    );
  });
});
