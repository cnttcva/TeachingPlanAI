import type {
  EducationPlanStructuredContentSnapshot,
  UpdateEducationPlanStructuredContentRequest,
} from '@teaching-plan-ai/contracts';

import type { AuthenticatedPrincipal } from '../../authentication/application/authenticated-principal';
import type { EducationPlanDocumentTextExtractor } from './document-text-extractor-port';
import type { EducationPlanRepository } from './education-plan.repository-port';
import {
  EducationPlanNotFoundError,
  EducationPlanService,
  EducationPlanValidationError,
} from './education-plan.service';

const planId = '11111111-1111-4111-8111-111111111111';

const principal = {
  sessionId: '22222222-2222-4222-8222-222222222222',
  userId: '33333333-3333-4333-8333-333333333333',
  schoolUnitMembershipId: '44444444-4444-4444-8444-444444444444',
  schoolUnitId: '55555555-5555-4555-8555-555555555555',
} as AuthenticatedPrincipal;

const structuredContent: UpdateEducationPlanStructuredContentRequest = {
  schemaVersion: 'PL3/v1',
  distribution: [
    {
      lessonName: '  Bài 1. Tìm kiếm thông tin số  ',
      periods: 2,
      timing: ' Tuần 1 ',
      teachingEquipment: ' Máy tính kết nối Internet ',
      teachingLocation: ' Phòng học ',
    },
  ],
  electiveTopics: [],
  otherDuties: [' Bồi dưỡng học sinh giỏi. '],
};

const snapshot: EducationPlanStructuredContentSnapshot = {
  educationPlanId: planId,
  planRevision: 3,
  planStatus: 'DRAFT',
  structuredContent: {
    schemaVersion: 'PL3/v1',
    distribution: [
      {
        lessonName: 'Bài 1. Tìm kiếm thông tin số',
        periods: 2,
        timing: 'Tuần 1',
        teachingEquipment: 'Máy tính kết nối Internet',
        teachingLocation: 'Phòng học',
      },
    ],
    electiveTopics: [],
    otherDuties: ['Bồi dưỡng học sinh giỏi.'],
  },
};

function createHarness() {
  const readStructuredContent = jest.fn();
  const updateStructuredContent = jest.fn();

  const repository = {
    readStructuredContent,
    updateStructuredContent,
  } as unknown as EducationPlanRepository;

  const documentTextExtractor = {
    extract: jest.fn(),
  } as unknown as EducationPlanDocumentTextExtractor;

  const now = new Date('2026-08-11T03:30:00.000Z');

  const service = new EducationPlanService(repository, documentTextExtractor, () => now);

  return {
    service,
    readStructuredContent,
    updateStructuredContent,
    now,
  };
}

describe('EducationPlanService structured PL III content', () => {
  it('reads structured content only inside authenticated owner scope', async () => {
    const harness = createHarness();

    harness.readStructuredContent.mockResolvedValue(snapshot);

    await expect(harness.service.getStructuredContent(principal, planId)).resolves.toEqual(
      snapshot,
    );

    expect(harness.readStructuredContent).toHaveBeenCalledWith({
      id: planId,
      schoolUnitId: principal.schoolUnitId,
      ownerMembershipId: principal.schoolUnitMembershipId,
    });
  });

  it('maps missing or non-owned structured content to EducationPlanNotFoundError', async () => {
    const harness = createHarness();

    harness.readStructuredContent.mockResolvedValue(null);

    await expect(harness.service.getStructuredContent(principal, planId)).rejects.toBeInstanceOf(
      EducationPlanNotFoundError,
    );
  });

  it('normalizes and persists a valid PL3/v1 payload', async () => {
    const harness = createHarness();

    harness.updateStructuredContent.mockResolvedValue(snapshot);

    await expect(
      harness.service.updateStructuredContent(principal, planId, structuredContent),
    ).resolves.toEqual(snapshot);

    expect(harness.updateStructuredContent).toHaveBeenCalledWith({
      id: planId,
      schoolUnitId: principal.schoolUnitId,
      ownerMembershipId: principal.schoolUnitMembershipId,
      structuredContent: {
        schemaVersion: 'PL3/v1',
        distribution: [
          {
            lessonName: 'Bài 1. Tìm kiếm thông tin số',
            periods: 2,
            timing: 'Tuần 1',
            teachingEquipment: 'Máy tính kết nối Internet',
            teachingLocation: 'Phòng học',
          },
        ],
        electiveTopics: [],
        otherDuties: ['Bồi dưỡng học sinh giỏi.'],
      },
      updatedAt: harness.now,
    });
  });

  it('rejects an unsupported structured-content schema version', async () => {
    const harness = createHarness();

    await expect(
      harness.service.updateStructuredContent(principal, planId, {
        ...structuredContent,
        schemaVersion: 'PL3/v2',
      }),
    ).rejects.toBeInstanceOf(EducationPlanValidationError);

    expect(harness.updateStructuredContent).not.toHaveBeenCalled();
  });

  it('rejects extra fields instead of silently persisting unknown PL III data', async () => {
    const harness = createHarness();

    await expect(
      harness.service.updateStructuredContent(principal, planId, {
        ...structuredContent,
        browserSelectedSchoolUnitId: 'malicious',
      }),
    ).rejects.toBeInstanceOf(EducationPlanValidationError);

    expect(harness.updateStructuredContent).not.toHaveBeenCalled();
  });

  it('rejects invalid period counts', async () => {
    const harness = createHarness();

    await expect(
      harness.service.updateStructuredContent(principal, planId, {
        ...structuredContent,
        distribution: [
          {
            ...structuredContent.distribution[0],
            periods: 0,
          },
        ],
      }),
    ).rejects.toBeInstanceOf(EducationPlanValidationError);

    expect(harness.updateStructuredContent).not.toHaveBeenCalled();
  });

  it('treats a DRAFT-only repository refusal as not found', async () => {
    const harness = createHarness();

    harness.updateStructuredContent.mockResolvedValue(null);

    await expect(
      harness.service.updateStructuredContent(principal, planId, structuredContent),
    ).rejects.toBeInstanceOf(EducationPlanNotFoundError);
  });

  it('fails closed for an invalid plan UUID before repository access', async () => {
    const harness = createHarness();

    await expect(
      harness.service.getStructuredContent(principal, 'not-a-uuid'),
    ).rejects.toBeInstanceOf(EducationPlanNotFoundError);

    expect(harness.readStructuredContent).not.toHaveBeenCalled();
  });
});
