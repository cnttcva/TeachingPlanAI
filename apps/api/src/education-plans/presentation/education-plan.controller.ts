import type {
  CreateEducationPlanRequest,
  EducationPlan,
  EducationPlanDetail,
  EducationPlanStructuredContentSnapshot,
  UpdateEducationPlanConditionsRequest,
  UpdateEducationPlanContentRequest,
  UpdateEducationPlanStructuredContentRequest,
  UpdateEducationPlanSummaryRequest,
} from '@teaching-plan-ai/contracts';
import {
  BadRequestException,
  Body,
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
  ): Promise<EducationPlanDetail> {
    if (file === undefined) {
      throw new BadRequestException({
        code: 'EDUCATION_PLAN_DOCUMENT_REQUIRED',
        message: 'Chưa chọn file Word để nhập.',
      });
    }

    try {
      return await this.educationPlanService.importDocx(request.authenticatedPrincipal, id, {
        fileName: file.originalname,
        mimeType: file.mimetype,
        size: file.size,
        bytes: new Uint8Array(file.buffer),
      });
    } catch (error: unknown) {
      return throwHttpApplicationError(error);
    }
  }
}
