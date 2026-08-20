import type {
  CreateEducationPlanRequest,
  EducationPlan,
  EducationPlanDetail,
  EducationPlanDocxImportPreview,
  EducationPlanStructuredContentSnapshot,
  UpdateEducationPlanConditionsRequest,
  UpdateEducationPlanContentRequest,
  UpdateEducationPlanStructuredContentRequest,
  UpdateEducationPlanSummaryRequest,
} from '@teaching-plan-ai/contracts';
import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  NotFoundException,
  Param,
  Patch,
  Post,
  Req,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Request } from 'express';

import type { AuthenticatedPrincipal } from '../../authentication/application/authenticated-principal';
import { SessionAuthenticationGuard } from '../../authentication/presentation/session-authentication.guard';
// eslint-disable-next-line @typescript-eslint/consistent-type-imports -- NestJS dependency injection requires the runtime class.
import {
  educationPlanDocxMaximumFileSize,
  EducationPlanDocumentImportError,
  EducationPlanDocumentImportTargetNotEmptyError,
  EducationPlanDocumentPreviewMismatchError,
  EducationPlanNotFoundError,
  EducationPlanService,
  EducationPlanValidationError,
} from '../application/education-plan.service';

interface AuthenticatedRequest extends Request {
  readonly authenticatedPrincipal: AuthenticatedPrincipal;
}

interface UploadedEducationPlanDocument {
  readonly buffer: Buffer;
  readonly originalname: string;
  readonly mimetype: string;
  readonly size: number;
}

function decodeSourceDocumentFileName(value: unknown, fallback: string): string {
  if (value === undefined) {
    return fallback;
  }

  if (typeof value !== 'string' || value.length === 0 || value.length > 2_048) {
    throw new BadRequestException({
      code: 'EDUCATION_PLAN_DOCUMENT_INVALID',
      message: 'T\u00ean file Word kh\u00f4ng h\u1ee3p l\u1ec7.',
    });
  }

  let decoded: string;

  try {
    decoded = decodeURIComponent(value).normalize('NFC');
  } catch {
    throw new BadRequestException({
      code: 'EDUCATION_PLAN_DOCUMENT_INVALID',
      message: 'T\u00ean file Word kh\u00f4ng h\u1ee3p l\u1ec7.',
    });
  }

  if (
    decoded.length === 0 ||
    decoded.length > 255 ||
    /[\u0000-\u001f\u007f]/.test(decoded) ||
    decoded.includes('/') ||
    decoded.includes('\\') ||
    !decoded.toLowerCase().endsWith('.docx')
  ) {
    throw new BadRequestException({
      code: 'EDUCATION_PLAN_DOCUMENT_INVALID',
      message: 'T\u00ean file Word kh\u00f4ng h\u1ee3p l\u1ec7.',
    });
  }

  return decoded;
}
function throwHttpApplicationError(error: unknown): never {
  if (error instanceof EducationPlanValidationError) {
    throw new BadRequestException({
      code: 'EDUCATION_PLAN_REQUEST_INVALID',
      message: 'Thông tin Kế hoạch giáo dục chưa hợp lệ.',
    });
  }

  if (error instanceof EducationPlanDocumentImportError) {
    throw new BadRequestException({
      code: 'EDUCATION_PLAN_DOCUMENT_INVALID',
      message: 'File Word không hợp lệ, không có nội dung hoặc vượt quá giới hạn cho phép.',
    });
  }

  if (error instanceof EducationPlanDocumentImportTargetNotEmptyError) {
    throw new ConflictException({
      code: 'EDUCATION_PLAN_DOCUMENT_IMPORT_TARGET_NOT_EMPTY',
      message:
        'Chỉ có thể nhập Word vào Kế hoạch giáo dục bản nháp chưa có nội dung Phụ lục III.',
    });
  }

  if (error instanceof EducationPlanDocumentPreviewMismatchError) {
    throw new ConflictException({
      code: 'EDUCATION_PLAN_DOCUMENT_PREVIEW_MISMATCH',
      message: 'Tệp đã thay đổi sau khi xem trước. Vui lòng xem trước lại trước khi nhập.',
    });
  }

  if (error instanceof EducationPlanNotFoundError) {
    throw new NotFoundException({
      code: 'EDUCATION_PLAN_NOT_FOUND',
      message: 'Không tìm thấy Kế hoạch giáo dục.',
    });
  }

  throw error;
}

@Controller('education-plans')
@UseGuards(SessionAuthenticationGuard)
export class EducationPlanController {
  constructor(private readonly educationPlanService: EducationPlanService) {}

  @Get()
  async list(@Req() request: AuthenticatedRequest): Promise<readonly EducationPlan[]> {
    return await this.educationPlanService.list(request.authenticatedPrincipal);
  }

  @Get(':id/structured-content')
  async getStructuredContent(
    @Req() request: AuthenticatedRequest,
    @Param('id') id: string,
  ): Promise<EducationPlanStructuredContentSnapshot> {
    try {
      return await this.educationPlanService.getStructuredContent(
        request.authenticatedPrincipal,
        id,
      );
    } catch (error: unknown) {
      return throwHttpApplicationError(error);
    }
  }

  @Patch(':id/structured-content')
  async updateStructuredContent(
    @Req() request: AuthenticatedRequest,
    @Param('id') id: string,
    @Body() body: UpdateEducationPlanStructuredContentRequest,
  ): Promise<EducationPlanStructuredContentSnapshot> {
    try {
      return await this.educationPlanService.updateStructuredContent(
        request.authenticatedPrincipal,
        id,
        body,
      );
    } catch (error: unknown) {
      return throwHttpApplicationError(error);
    }
  }

  @Get(':id')
  async getById(
    @Req() request: AuthenticatedRequest,
    @Param('id') id: string,
  ): Promise<EducationPlanDetail> {
    try {
      return await this.educationPlanService.getById(request.authenticatedPrincipal, id);
    } catch (error: unknown) {
      return throwHttpApplicationError(error);
    }
  }

  @Post()
  async create(
    @Req() request: AuthenticatedRequest,
    @Body() body: CreateEducationPlanRequest,
  ): Promise<EducationPlan> {
    try {
      return await this.educationPlanService.create(request.authenticatedPrincipal, body);
    } catch (error: unknown) {
      return throwHttpApplicationError(error);
    }
  }

  @Patch(':id/summary')
  async updateSummary(
    @Req() request: AuthenticatedRequest,
    @Param('id') id: string,
    @Body() body: UpdateEducationPlanSummaryRequest,
  ): Promise<EducationPlan> {
    try {
      return await this.educationPlanService.updateSummary(
        request.authenticatedPrincipal,
        id,
        body,
      );
    } catch (error: unknown) {
      return throwHttpApplicationError(error);
    }
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async deleteDraft(@Req() request: AuthenticatedRequest, @Param('id') id: string): Promise<void> {
    try {
      await this.educationPlanService.deleteDraft(request.authenticatedPrincipal, id);
    } catch (error: unknown) {
      return throwHttpApplicationError(error);
    }
  }

  @Patch(':id/content')
  async updateContent(
    @Req() request: AuthenticatedRequest,
    @Param('id') id: string,
    @Body() body: UpdateEducationPlanContentRequest,
  ): Promise<EducationPlanDetail> {
    try {
      return await this.educationPlanService.updateContent(
        request.authenticatedPrincipal,
        id,
        body,
      );
    } catch (error: unknown) {
      return throwHttpApplicationError(error);
    }
  }

  @Patch(':id/administrative-metadata')
  async updateAdministrativeMetadata(
    @Req() request: AuthenticatedRequest,
    @Param('id') id: string,
    @Body() body: unknown,
  ): Promise<EducationPlanDetail> {
    try {
      return await this.educationPlanService.updateAdministrativeMetadata(
        request.authenticatedPrincipal,
        id,
        body,
      );
    } catch (error: unknown) {
      return throwHttpApplicationError(error);
    }
  }
  @Patch(':id/conditions')
  async updateConditions(
    @Req() request: AuthenticatedRequest,
    @Param('id') id: string,
    @Body() body: UpdateEducationPlanConditionsRequest,
  ): Promise<EducationPlanDetail> {
    try {
      return await this.educationPlanService.updateConditions(
        request.authenticatedPrincipal,
        id,
        body,
      );
    } catch (error: unknown) {
      return throwHttpApplicationError(error);
    }
  }

  @Post(':id/import-docx')
  @HttpCode(HttpStatus.OK)
  @UseInterceptors(
    FileInterceptor('file', {
      limits: {
        files: 1,
        fileSize: educationPlanDocxMaximumFileSize,
      },
    }),
  )
  async importDocx(
    @Req() request: AuthenticatedRequest,
    @Param('id') id: string,
    @UploadedFile() file: UploadedEducationPlanDocument | undefined,
    @Body() body: {
      readonly action?: unknown;
      readonly previewFingerprint?: unknown;
      readonly sourceFileNameEncoded?: unknown;
    },
  ): Promise<EducationPlanDetail | EducationPlanDocxImportPreview> {
    if (file === undefined) {
      throw new BadRequestException({
        code: 'EDUCATION_PLAN_DOCUMENT_REQUIRED',
        message: 'Chưa chọn file Word để nhập.',
      });
    }

    const document = {
      fileName: decodeSourceDocumentFileName(body.sourceFileNameEncoded, file.originalname),
      mimeType: file.mimetype,
      size: file.size,
      bytes: new Uint8Array(file.buffer),
    };

    try {
      if (body.action === 'preview') {
        return await this.educationPlanService.previewDocx(
          request.authenticatedPrincipal,
          id,
          document,
        );
      }

      if (body.action === 'confirm' && typeof body.previewFingerprint === 'string') {
        return await this.educationPlanService.confirmDocx(
          request.authenticatedPrincipal,
          id,
          document,
          body.previewFingerprint,
        );
      }

      throw new BadRequestException({
        code: 'EDUCATION_PLAN_DOCUMENT_ACTION_INVALID',
        message: 'Thao tác nhập Word chưa hợp lệ.',
      });
    } catch (error: unknown) {
      if (error instanceof BadRequestException) {
        throw error;
      }

      return throwHttpApplicationError(error);
    }
  }
}
