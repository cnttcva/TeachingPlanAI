import { ConflictException, NotFoundException, StreamableFile } from '@nestjs/common';

import type { AuthenticatedPrincipal } from '../../authentication/application/authenticated-principal';
import type { AuthenticatedRequest } from '../../authentication/presentation/session-authentication.guard';
import type { Pl3EducationPlanExportService } from '../application/pl3-education-plan-export.service';
import {
  Pl3EducationPlanExportInvalidStateError,
  Pl3EducationPlanExportNotFoundError,
} from '../application/pl3-education-plan-export.service';
import type { DocxPl3EducationPlanDocumentRenderer } from '../infrastructure/docx-pl3-education-plan-document-renderer';
import { Pl3EducationPlanExportController } from './pl3-education-plan-export.controller';

const principal: AuthenticatedPrincipal = {
  sessionId: '10000000-0000-4000-8000-000000000001',
  userId: '10000000-0000-4000-8000-000000000002',
  schoolUnitMembershipId: '10000000-0000-4000-8000-000000000003',
  schoolUnitId: '10000000-0000-4000-8000-000000000004',
};

const planId = '20000000-0000-4000-8000-000000000001';

const document = {
  schoolName: 'Trường THCS Chu Văn An',
  subjectGroupName: '',
  teacherName: 'Giáo viên Development',
  subjectName: 'Tin học',
  className: '6',
  academicYear: '2026-2027',
  distribution: [],
  electiveTopics: [],
  otherDuties: [],
  approvedDigitalIntegrations: [],
      approvedAiEducationIntegrations: [],
  signingPlace: '',
  signingDateText: '',
};

function createHarness() {
  const buildDocument = jest.fn().mockResolvedValue(document);
  const render = jest.fn().mockResolvedValue(new Uint8Array([0x50, 0x4b, 0x03, 0x04]));

  const controller = new Pl3EducationPlanExportController(
    {
      buildDocument,
    } as unknown as Pl3EducationPlanExportService,
    {
      render,
    } as unknown as DocxPl3EducationPlanDocumentRenderer,
  );

  const request = {
    authenticatedPrincipal: principal,
  } as AuthenticatedRequest;

  return {
    controller,
    request,
    buildDocument,
    render,
  };
}

describe('Pl3EducationPlanExportController', () => {
  it('creates a DOCX attachment from the authenticated finalized plan', async () => {
    const harness = createHarness();

    const result = await harness.controller.download(harness.request, planId);

    expect(result).toBeInstanceOf(StreamableFile);
    expect(harness.buildDocument).toHaveBeenCalledWith(principal, planId);
    expect(harness.render).toHaveBeenCalledWith(document);

    expect(result.getHeaders()).toEqual({
      type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      disposition: 'attachment; filename="PLIII_Tinhoc_6_NLS.docx"',
      length: 4,
    });
  });

  it('maps owner-scoped not-found to HTTP 404', async () => {
    const harness = createHarness();

    harness.buildDocument.mockRejectedValueOnce(new Pl3EducationPlanExportNotFoundError());

    await expect(harness.controller.download(harness.request, planId)).rejects.toBeInstanceOf(
      NotFoundException,
    );

    expect(harness.render).not.toHaveBeenCalled();
  });

  it('maps inconsistent finalized export data to HTTP 409', async () => {
    const harness = createHarness();

    harness.buildDocument.mockRejectedValueOnce(new Pl3EducationPlanExportInvalidStateError());

    await expect(harness.controller.download(harness.request, planId)).rejects.toBeInstanceOf(
      ConflictException,
    );

    expect(harness.render).not.toHaveBeenCalled();
  });
});
