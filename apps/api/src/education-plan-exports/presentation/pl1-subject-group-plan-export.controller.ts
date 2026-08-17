import { Buffer } from 'node:buffer';

import {
  ConflictException,
  Controller,
  ForbiddenException,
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
  Pl1SubjectGroupPlanExportForbiddenError,
  Pl1SubjectGroupPlanExportInvalidStateError,
  Pl1SubjectGroupPlanExportNotFinalizedError,
  Pl1SubjectGroupPlanExportNotFoundError,
  Pl1SubjectGroupPlanExportService,
} from '../application/pl1-subject-group-plan-export.service';
// eslint-disable-next-line @typescript-eslint/consistent-type-imports -- NestJS dependency injection requires runtime classes.
import { DocxPl1SubjectGroupPlanDocumentRenderer } from '../infrastructure/docx-pl1-subject-group-plan-document-renderer';

const docxContentType =
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

function createFileToken(value: string, fallback: string): string {
  const token = value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .replace(/[^A-Za-z0-9-]/g, '');

  return token.length > 0 ? token : fallback;
}

function createPl1ExportFileName(
  subjectGroupName: string,
  academicYear: string,
  documents: readonly {
    readonly subjectName: string;
    readonly gradeLevel: number;
  }[],
): string {
  const groupToken = createFileToken(subjectGroupName, 'Tochuyenmon');
  const yearToken = createFileToken(academicYear, 'Namhoc');

  if (documents.length === 1) {
    const document = documents[0];

    if (document !== undefined) {
      const subjectToken = createFileToken(
        document.subjectName,
        'Monhoc',
      );

      return `PLI_${subjectToken}_Khoi${document.gradeLevel}_${groupToken}_${yearToken}.docx`;
    }
  }

  return `PLI_${groupToken}_${yearToken}.docx`;
}

function throwExportHttpError(error: unknown): never {
  if (error instanceof Pl1SubjectGroupPlanExportNotFoundError) {
    throw new NotFoundException({
      code: 'SUBJECT_GROUP_PLAN_EXPORT_NOT_FOUND',
      message: 'Không tìm thấy Phụ lục I có thể xuất.',
    });
  }

  if (error instanceof Pl1SubjectGroupPlanExportForbiddenError) {
    throw new ForbiddenException({
      code: 'SUBJECT_GROUP_PLAN_EXPORT_FORBIDDEN',
      message:
        'Tài khoản hiện không có quyền xuất Phụ lục I của tổ chuyên môn này.',
    });
  }

  if (error instanceof Pl1SubjectGroupPlanExportNotFinalizedError) {
    throw new ConflictException({
      code: 'SUBJECT_GROUP_PLAN_EXPORT_REQUIRES_FINALIZED_PLAN',
      message: 'Chỉ có thể xuất Word sau khi Phụ lục I đã được chốt.',
    });
  }

  if (error instanceof Pl1SubjectGroupPlanExportInvalidStateError) {
    throw new ConflictException({
      code: 'SUBJECT_GROUP_PLAN_EXPORT_INVALID_STATE',
      message:
        'Dữ liệu Phụ lục I đã chốt không còn nhất quán để xuất Word.',
    });
  }

  throw error;
}

@Controller('subject-group-plans')
@UseGuards(SessionAuthenticationGuard)
export class Pl1SubjectGroupPlanExportController {
  constructor(
    private readonly service: Pl1SubjectGroupPlanExportService,
    private readonly renderer: DocxPl1SubjectGroupPlanDocumentRenderer,
  ) {}

  @Get(':id/exports/pl1.docx')
  @Header('Cache-Control', 'no-store')
  @Header('X-Content-Type-Options', 'nosniff')
  async download(
    @Req() request: AuthenticatedRequest,
    @Param('id') id: string,
  ): Promise<StreamableFile> {
    try {
      const document = await this.service.buildDocument(
        request.authenticatedPrincipal,
        id,
      );
      const bytes = await this.renderer.render(document);
      const fileName = createPl1ExportFileName(
        document.subjectGroupName,
        document.academicYear,
        document.documents,
      );

      return new StreamableFile(Buffer.from(bytes), {
        type: docxContentType,
        disposition: `attachment; filename="${fileName}"`,
        length: bytes.byteLength,
      });
    } catch (error: unknown) {
      return throwExportHttpError(error);
    }
  }
}
