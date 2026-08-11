import type { EducationPlanDetail } from '@teaching-plan-ai/contracts';

import type { AuthenticatedPrincipal } from '../../authentication/application/authenticated-principal';
import type {
  EducationPlanDocumentExtraction,
  EducationPlanDocumentSource,
  EducationPlanDocumentTextExtractor,
} from './document-text-extractor-port';
import type { EducationPlanRepository } from './education-plan.repository-port';
import {
  EducationPlanDocumentImportError,
  EducationPlanNotFoundError,
  EducationPlanService,
} from './education-plan.service';

const planId = '11111111-1111-4111-8111-111111111111';

const principal = {
  sessionId: '22222222-2222-4222-8222-222222222222',
  userId: '33333333-3333-4333-8333-333333333333',
  schoolUnitMembershipId: '44444444-4444-4444-8444-444444444444',
  schoolUnitId: '55555555-5555-4555-8555-555555555555',
} as AuthenticatedPrincipal;

const source: EducationPlanDocumentSource = {
  fileName: 'ke-hoach.docx',
  mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  size: 4,
  bytes: Uint8Array.from([0x50, 0x4b, 0x03, 0x04]),
};

const extraction: EducationPlanDocumentExtraction = {
  contentText: 'Nội dung kế hoạch được trích xuất.',
  structuredContent: {
    schemaVersion: 'PL3/v1',
    distribution: [
      {
        lessonName: '  Bài 1. Tìm kiếm thông tin số  ',
        periods: 2,
        timing: ' Tuần 1 ',
        teachingEquipment: ' ',
        teachingLocation: ' Phòng học ',
      },
    ],
    electiveTopics: [],
    otherDuties: [' Bồi dưỡng học sinh giỏi. '],
  },
};

const updatedPlan: EducationPlanDetail = {
  id: planId,
  title: 'Kế hoạch Tin học 6',
  academicYear: '2026-2027',
  subjectName: 'Tin học',
  gradeLevel: 6,
  status: 'DRAFT',
  revision: 2,
  createdAt: '2026-08-11T00:00:00.000Z',
  updatedAt: '2026-08-11T03:30:00.000Z',
  finalizedAt: null,
  contentText: extraction.contentText,
  conditions: null,
};

function createHarness() {
  const updateImportedDocument = jest.fn();
  const extract = jest.fn();

  const repository = {
    updateImportedDocument,
  } as unknown as EducationPlanRepository;

  const documentTextExtractor = {
    extract,
  } as unknown as EducationPlanDocumentTextExtractor;

  const now = new Date('2026-08-11T03:30:00.000Z');

  const service = new EducationPlanService(repository, documentTextExtractor, () => now);

  return {
    service,
    updateImportedDocument,
    extract,
    now,
  };
}

describe('EducationPlanService DOCX structured import', () => {
  it('persists content text and detected PL III structure in one repository operation', async () => {
    const harness = createHarness();

    harness.extract.mockResolvedValue(extraction);
    harness.updateImportedDocument.mockResolvedValue(updatedPlan);

    await expect(harness.service.importDocx(principal, planId, source)).resolves.toEqual(
      updatedPlan,
    );

    expect(harness.updateImportedDocument).toHaveBeenCalledTimes(1);

    expect(harness.updateImportedDocument).toHaveBeenCalledWith({
      id: planId,
      schoolUnitId: principal.schoolUnitId,
      ownerMembershipId: principal.schoolUnitMembershipId,
      contentText: extraction.contentText,
      structuredContent: {
        schemaVersion: 'PL3/v1',
        distribution: [
          {
            lessonName: 'Bài 1. Tìm kiếm thông tin số',
            periods: 2,
            timing: 'Tuần 1',
            teachingEquipment: '',
            teachingLocation: 'Phòng học',
          },
        ],
        electiveTopics: [],
        otherDuties: ['Bồi dưỡng học sinh giỏi.'],
      },
      updatedAt: harness.now,
    });
  });

  it('persists null projection when the DOCX has text but no safely recognized PL III table', async () => {
    const harness = createHarness();

    harness.extract.mockResolvedValue({
      contentText: 'Nội dung Word không theo bảng PL III.',
      structuredContent: null,
    });

    harness.updateImportedDocument.mockResolvedValue({
      ...updatedPlan,
      contentText: 'Nội dung Word không theo bảng PL III.',
    });

    await harness.service.importDocx(principal, planId, source);

    expect(harness.updateImportedDocument).toHaveBeenCalledWith(
      expect.objectContaining({
        structuredContent: null,
      }),
    );
  });

  it('maps a malformed DOCX extraction to EducationPlanDocumentImportError', async () => {
    const harness = createHarness();

    harness.extract.mockRejectedValue(new Error('invalid docx'));

    await expect(harness.service.importDocx(principal, planId, source)).rejects.toBeInstanceOf(
      EducationPlanDocumentImportError,
    );

    expect(harness.updateImportedDocument).not.toHaveBeenCalled();
  });

  it('maps DRAFT-only repository refusal to EducationPlanNotFoundError', async () => {
    const harness = createHarness();

    harness.extract.mockResolvedValue(extraction);
    harness.updateImportedDocument.mockResolvedValue(null);

    await expect(harness.service.importDocx(principal, planId, source)).rejects.toBeInstanceOf(
      EducationPlanNotFoundError,
    );
  });
});
