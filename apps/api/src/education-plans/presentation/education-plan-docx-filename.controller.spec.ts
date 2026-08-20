import { BadRequestException } from '@nestjs/common';

import type { AuthenticatedPrincipal } from '../../authentication/application/authenticated-principal';
import type { EducationPlanService } from '../application/education-plan.service';
import { EducationPlanController } from './education-plan.controller';

const planId = '11111111-1111-4111-8111-111111111111';

const principal = {
  sessionId: '22222222-2222-4222-8222-222222222222',
  userId: '33333333-3333-4333-8333-333333333333',
  schoolUnitMembershipId: '44444444-4444-4444-8444-444444444444',
  schoolUnitId: '55555555-5555-4555-8555-555555555555',
} as AuthenticatedPrincipal;

const unicodeFileName = 'To\u00e1n 7_PLIII_chu\u1ea9n h\u00f3a.docx';

function createHarness() {
  const previewDocx = jest.fn().mockResolvedValue({ ok: true });

  const service = {
    previewDocx,
  } as unknown as EducationPlanService;

  const controller = new EducationPlanController(service);

  const request = {
    authenticatedPrincipal: principal,
  } as Parameters<EducationPlanController['importDocx']>[0];

  const file = {
    buffer: Buffer.from([0x50, 0x4b, 0x03, 0x04]),
    originalname: 'upload.docx',
    mimetype: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    size: 4,
  } as Parameters<EducationPlanController['importDocx']>[2];

  return {
    controller,
    request,
    file,
    previewDocx,
  };
}

describe('EducationPlanController DOCX Unicode filename metadata', () => {
  it('uses the separately encoded browser filename instead of multipart originalname', async () => {
    const harness = createHarness();

    await harness.controller.importDocx(harness.request, planId, harness.file, {
      action: 'preview',
      sourceFileNameEncoded: encodeURIComponent(unicodeFileName),
    });

    expect(harness.previewDocx).toHaveBeenCalledWith(
      principal,
      planId,
      expect.objectContaining({
        fileName: unicodeFileName,
        mimeType: harness.file?.mimetype,
        size: 4,
      }),
    );
  });

  it('rejects malformed encoded filename metadata before calling the import service', async () => {
    const harness = createHarness();

    await expect(
      harness.controller.importDocx(harness.request, planId, harness.file, {
        action: 'preview',
        sourceFileNameEncoded: '%E0%A4%A',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);

    expect(harness.previewDocx).not.toHaveBeenCalled();
  });
});
