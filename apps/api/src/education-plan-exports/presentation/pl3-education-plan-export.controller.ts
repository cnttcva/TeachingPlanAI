import { Buffer } from 'node:buffer';

import {
  ConflictException,
  Controller,
  Get,
  Header,
  NotFoundException,
  Param,
  Req,
  StreamableFile,
  UseGuards,
} from '@nestjs/common';

import type { AuthenticatedRequest } from '../../authentication/presentation/session-authentication.guard';
import { SessionAuthenticationGuard } from '../../authentication/presentation/session-authentication.guard';
// eslint-disable-next-line @typescript-eslint/consistent-type-imports -- NestJS dependency injection requires runtime classes.
import {
  Pl3EducationPlanExportInvalidStateError,
  Pl3EducationPlanExportNotFinalizedError,
  Pl3EducationPlanExportNotFoundError,
  Pl3EducationPlanExportService,
} from '../application/pl3-education-plan-export.service';
// eslint-disable-next-line @typescript-eslint/consistent-type-imports -- NestJS dependency injection requires runtime classes.
import { DocxPl3EducationPlanDocumentRenderer } from '../infrastructure/docx-pl3-education-plan-document-renderer';

const docxContentType = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

function createPl3ExportFileName(subjectName: string, className: string): string {
  const subjectToken = subjectName
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .replace(/[^A-Za-z0-9]/g, '');

  const classToken = className.replace(/[^A-Za-z0-9]/g, '');

  const safeSubjectToken = subjectToken.length > 0 ? subjectToken : 'Monhoc';
  const safeClassToken = classToken.length > 0 ? classToken : 'Lop';

  return `PLIII_${safeSubjectToken}_${safeClassToken}_NLS.docx`;
}

function throwExportHttpError(error: unknown): never {
  if (error instanceof Pl3EducationPlanExportNotFoundError) {
    throw new NotFoundException({
      code: 'EDUCATION_PLAN_EXPORT_NOT_FOUND',
      message: 'Không tìm thấy Kế hoạch giáo dục có thể xuất.',
    });
  }

  if (error instanceof Pl3EducationPlanExportNotFinalizedError) {
    throw new ConflictException({
      code: 'EDUCATION_PLAN_EXPORT_REQUIRES_FINALIZED_PLAN',
      message: 'Chỉ có thể xuất Word sau khi Kế hoạch giáo dục đã được chốt.',
    });
  }

  if (error instanceof Pl3EducationPlanExportInvalidStateError) {
    throw new ConflictException({
      code: 'EDUCATION_PLAN_EXPORT_INVALID_STATE',
      message: 'Dữ liệu Kế hoạch giáo dục hoặc nội dung rà soát không còn nhất quán để xuất Word.',
    });
  }

  throw error;
}

@Controller('education-plans')
@UseGuards(SessionAuthenticationGuard)
export class Pl3EducationPlanExportController {
  constructor(
    private readonly service: Pl3EducationPlanExportService,
    private readonly renderer: DocxPl3EducationPlanDocumentRenderer,
  ) {}

  @Get(':id/exports/pl3.docx')
  @Header('Cache-Control', 'no-store')
  @Header('X-Content-Type-Options', 'nosniff')
  async download(
    @Req() request: AuthenticatedRequest,
    @Param('id') id: string,
  ): Promise<StreamableFile> {
    try {
      const document = await this.service.buildDocument(request.authenticatedPrincipal, id);

      const bytes = await this.renderer.render(document);

      return new StreamableFile(Buffer.from(bytes), {
        type: docxContentType,
        disposition: `attachment; filename="${createPl3ExportFileName(document.subjectName, document.className)}"`,
        length: bytes.byteLength,
      });
    } catch (error: unknown) {
      return throwExportHttpError(error);
    }
  }
}
