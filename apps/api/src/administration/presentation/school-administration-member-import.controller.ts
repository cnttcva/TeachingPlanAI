import type {
  SchoolAdministrationMemberImportConfirmResult,
  SchoolAdministrationMemberImportPreview,
} from '@teaching-plan-ai/contracts';
import {
  BadRequestException,
  ConflictException,
  Controller,
  ForbiddenException,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';

import type { AuthenticatedPrincipal } from '../../authentication/application/authenticated-principal';
import { SessionAuthenticationGuard } from '../../authentication/presentation/session-authentication.guard';
import {
  SchoolAdministrationConflictError,
  SchoolAdministrationForbiddenError,
  SchoolAdministrationValidationError,
} from '../application/school-administration.service';
import {
  schoolAdministrationMemberImportMaximumFileSize,
} from '../application/school-administration-member-import';
// eslint-disable-next-line @typescript-eslint/consistent-type-imports -- NestJS dependency injection requires the runtime class.
import {
  SchoolAdministrationMemberImportService,
} from '../application/school-administration-member-import.service';

interface AuthenticatedAdministrationImportRequest {
  readonly authenticatedPrincipal: AuthenticatedPrincipal;
}

interface UploadedSchoolAdministrationMemberImportFile {
  readonly buffer: Buffer;
  readonly originalname: string;
  readonly mimetype: string;
  readonly size: number;
}

async function mapImportError<T>(operation: () => Promise<T>): Promise<T> {
  try {
    return await operation();
  } catch (error) {
    if (error instanceof SchoolAdministrationValidationError) {
      throw new BadRequestException({
        code: 'SCHOOL_ADMINISTRATION_MEMBER_IMPORT_INVALID',
        message: error.message,
      });
    }

    if (error instanceof SchoolAdministrationForbiddenError) {
      throw new ForbiddenException({
        code: 'SCHOOL_ADMINISTRATION_FORBIDDEN',
        message: error.message,
      });
    }

    if (error instanceof SchoolAdministrationConflictError) {
      throw new ConflictException({
        code: 'SCHOOL_ADMINISTRATION_MEMBER_IMPORT_CONFLICT',
        message: error.message,
      });
    }

    throw error;
  }
}

function requireUploadedFile(
  file: UploadedSchoolAdministrationMemberImportFile | undefined,
): UploadedSchoolAdministrationMemberImportFile {
  if (file === undefined) {
    throw new BadRequestException({
      code: 'SCHOOL_ADMINISTRATION_MEMBER_IMPORT_FILE_REQUIRED',
      message: 'Chưa chọn file Excel để import.',
    });
  }

  return file;
}

@Controller('administration/member-import')
@UseGuards(SessionAuthenticationGuard)
export class SchoolAdministrationMemberImportController {
  constructor(private readonly service: SchoolAdministrationMemberImportService) {}

  @Post('preview')
  @HttpCode(HttpStatus.OK)
  @UseInterceptors(
    FileInterceptor('file', {
      limits: {
        files: 1,
        fileSize: schoolAdministrationMemberImportMaximumFileSize,
      },
    }),
  )
  preview(
    @Req() request: AuthenticatedAdministrationImportRequest,
    @UploadedFile() uploadedFile: UploadedSchoolAdministrationMemberImportFile | undefined,
  ): Promise<SchoolAdministrationMemberImportPreview> {
    const file = requireUploadedFile(uploadedFile);

    return mapImportError(() =>
      this.service.preview(request.authenticatedPrincipal, {
        fileName: file.originalname,
        mimeType: file.mimetype,
        size: file.size,
        bytes: new Uint8Array(file.buffer),
      }),
    );
  }

  @Post('confirm')
  @HttpCode(HttpStatus.OK)
  @UseInterceptors(
    FileInterceptor('file', {
      limits: {
        files: 1,
        fileSize: schoolAdministrationMemberImportMaximumFileSize,
      },
    }),
  )
  confirm(
    @Req() request: AuthenticatedAdministrationImportRequest,
    @UploadedFile() uploadedFile: UploadedSchoolAdministrationMemberImportFile | undefined,
  ): Promise<SchoolAdministrationMemberImportConfirmResult> {
    const file = requireUploadedFile(uploadedFile);

    return mapImportError(() =>
      this.service.confirm(request.authenticatedPrincipal, {
        fileName: file.originalname,
        mimeType: file.mimetype,
        size: file.size,
        bytes: new Uint8Array(file.buffer),
      }),
    );
  }
}
