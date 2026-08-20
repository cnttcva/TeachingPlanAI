import type {
  EducationPlanDetail,
  EducationPlanStructuredContentSnapshot,
} from '@teaching-plan-ai/contracts';

import type { AuthenticatedPrincipal } from '../../authentication/application/authenticated-principal';
import type {
  EducationPlanDocumentExtraction,
  EducationPlanDocumentSource,
  EducationPlanDocumentTextExtractor,
} from './document-text-extractor-port';
import type { EducationPlanRepository } from './education-plan.repository-port';
import {
  EducationPlanDocumentImportError,
  EducationPlanDocumentImportTargetNotEmptyError,
  EducationPlanDocumentPreviewMismatchError,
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

const emptyPlan: EducationPlanDetail = {
  id: planId,
  title: 'Kế hoạch Tin học 6',
  academicYear: '2026-2027',
  subjectName: 'Tin học',
  gradeLevel: 6,
  status: 'DRAFT',
  previousPlanId: null,
  planVersion: 1,
  revision: 1,
  createdAt: '2026-08-11T00:00:00.000Z',
  updatedAt: '2026-08-11T00:00:00.000Z',
  finalizedAt: null,
  contentText: null,
  conditions: null,
};

const emptyStructuredSnapshot: EducationPlanStructuredContentSnapshot = {
  educationPlanId: planId,
  planRevision: 1,
  planStatus: 'DRAFT',
  structuredContent: null,
};

const updatedPlan: EducationPlanDetail = {
  ...emptyPlan,
  revision: 2,
  updatedAt: '2026-08-11T03:30:00.000Z',
  contentText: extraction.contentText,
};

function createHarness() {
  const readById = jest.fn().mockResolvedValue(emptyPlan);
  const readStructuredContent = jest.fn().mockResolvedValue(emptyStructuredSnapshot);
  const updateImportedDocument = jest.fn();
  const extract = jest.fn();

  const repository = {
    readById,
    readStructuredContent,
    updateImportedDocument,
  } as unknown as EducationPlanRepository;

  const documentTextExtractor = {
    extract,
  } as unknown as EducationPlanDocumentTextExtractor;

  const now = new Date('2026-08-11T03:30:00.000Z');
  const service = new EducationPlanService(repository, documentTextExtractor, () => now);

  return {
    service,
    readById,
    readStructuredContent,
    updateImportedDocument,
    extract,
    now,
  };
}

describe('EducationPlanService DOCX preview and confirm', () => {
  it('previews a recognized PL III without persisting any plan data', async () => {
    const harness = createHarness();
    harness.extract.mockResolvedValue(extraction);

    const preview = await harness.service.previewDocx(principal, planId, source);

    expect(preview).toEqual({
      fileName: source.fileName,
      fileSize: source.size,
      previewFingerprint: expect.stringMatching(/^[0-9a-f]{64}$/),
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
      distributionCount: 1,
      totalPeriods: 2,
      electiveTopicCount: 0,
      otherDutyCount: 1,
    });

    expect(harness.updateImportedDocument).not.toHaveBeenCalled();
    expect(harness.readById).toHaveBeenCalledWith({
      id: planId,
      schoolUnitId: principal.schoolUnitId,
      ownerMembershipId: principal.schoolUnitMembershipId,
    });
  });

  it('confirms only the same file that was previously previewed', async () => {
    const harness = createHarness();
    harness.extract.mockResolvedValue(extraction);
    harness.updateImportedDocument.mockResolvedValue(updatedPlan);

    const preview = await harness.service.previewDocx(principal, planId, source);

    await expect(
      harness.service.confirmDocx(principal, planId, source, preview.previewFingerprint),
    ).resolves.toEqual(updatedPlan);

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

  it('rejects confirmation when the file does not match the preview fingerprint', async () => {
    const harness = createHarness();

    await expect(
      harness.service.confirmDocx(principal, planId, source, '0'.repeat(64)),
    ).rejects.toBeInstanceOf(EducationPlanDocumentPreviewMismatchError);

    expect(harness.extract).not.toHaveBeenCalled();
    expect(harness.updateImportedDocument).not.toHaveBeenCalled();
  });

  it('blocks preview when the plan already has source content', async () => {
    const harness = createHarness();

    harness.readById.mockResolvedValue({
      ...emptyPlan,
      contentText: 'Đã có nội dung.',
    });

    await expect(harness.service.previewDocx(principal, planId, source)).rejects.toBeInstanceOf(
      EducationPlanDocumentImportTargetNotEmptyError,
    );

    expect(harness.extract).not.toHaveBeenCalled();
    expect(harness.updateImportedDocument).not.toHaveBeenCalled();
  });

  it('rejects a DOCX that does not contain a safely recognized PL III structure', async () => {
    const harness = createHarness();

    harness.extract.mockResolvedValue({
      contentText: 'Nội dung Word không theo bảng PL III.',
      structuredContent: null,
    });

    await expect(harness.service.previewDocx(principal, planId, source)).rejects.toBeInstanceOf(
      EducationPlanDocumentImportError,
    );

    expect(harness.updateImportedDocument).not.toHaveBeenCalled();
  });

  it('fails closed when the target changes before the atomic confirm write', async () => {
    const harness = createHarness();
    harness.extract.mockResolvedValue(extraction);
    harness.updateImportedDocument.mockResolvedValue(null);

    const preview = await harness.service.previewDocx(principal, planId, source);

    await expect(
      harness.service.confirmDocx(principal, planId, source, preview.previewFingerprint),
    ).rejects.toBeInstanceOf(EducationPlanDocumentImportTargetNotEmptyError);
  });
});
