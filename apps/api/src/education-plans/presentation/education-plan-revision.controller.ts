import type {
  CreateEducationPlanRevisionRequestRequest,
  DecideEducationPlanRevisionRequestRequest,
  EducationPlanRevisionDecisionResult,
  EducationPlanRevisionPendingItem,
  EducationPlanRevisionRequest,
} from '@teaching-plan-ai/contracts';
import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  ForbiddenException,
  Get,
  HttpCode,
  HttpStatus,
  NotFoundException,
  Param,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { Request } from 'express';

import type { AuthenticatedPrincipal } from '../../authentication/application/authenticated-principal';
import { SessionAuthenticationGuard } from '../../authentication/presentation/session-authentication.guard';
// eslint-disable-next-line @typescript-eslint/consistent-type-imports -- NestJS dependency injection requires the runtime class.
import {
  EducationPlanRevisionConflictError,
  EducationPlanRevisionForbiddenError,
  EducationPlanRevisionNotFoundError,
  EducationPlanRevisionService,
  EducationPlanRevisionValidationError,
} from '../application/education-plan-revision.service';

interface AuthenticatedRequest extends Request {
  readonly authenticatedPrincipal: AuthenticatedPrincipal;
}

function mapConflict(error: EducationPlanRevisionConflictError): ConflictException {
  switch (error.reason) {
    case 'ALREADY_PENDING':
      return new ConflictException({
        code: 'EDUCATION_PLAN_REVISION_ALREADY_PENDING',
        message: 'K\u1ebf ho\u1ea1ch n\u00e0y \u0111\u00e3 c\u00f3 y\u00eau c\u1ea7u \u0111i\u1ec1u ch\u1ec9nh \u0111ang ch\u1edd xem x\u00e9t.',
      });

    case 'SOURCE_SUPERSEDED':
      return new ConflictException({
        code: 'EDUCATION_PLAN_REVISION_SOURCE_SUPERSEDED',
        message: 'K\u1ebf ho\u1ea1ch n\u00e0y \u0111\u00e3 c\u00f3 phi\u00ean b\u1ea3n k\u1ebf nhi\u1ec7m.',
      });

    case 'REQUEST_NOT_PENDING':
      return new ConflictException({
        code: 'EDUCATION_PLAN_REVISION_REQUEST_NOT_PENDING',
        message: 'Y\u00eau c\u1ea7u \u0111i\u1ec1u ch\u1ec9nh n\u00e0y kh\u00f4ng c\u00f2n \u1edf tr\u1ea1ng th\u00e1i ch\u1edd xem x\u00e9t.',
      });

    case 'SOURCE_NOT_ELIGIBLE':
      return new ConflictException({
        code: 'EDUCATION_PLAN_REVISION_SOURCE_NOT_ELIGIBLE',
        message: 'K\u1ebf ho\u1ea1ch ngu\u1ed3n kh\u00f4ng c\u00f2n \u0111\u1ee7 \u0111i\u1ec1u ki\u1ec7n \u0111\u1ec3 t\u1ea1o phi\u00ean b\u1ea3n \u0111i\u1ec1u ch\u1ec9nh.',
      });

    case 'SOURCE_SNAPSHOT_MISMATCH':
      return new ConflictException({
        code: 'EDUCATION_PLAN_REVISION_SOURCE_CHANGED',
        message: 'K\u1ebf ho\u1ea1ch ngu\u1ed3n \u0111\u00e3 thay \u0111\u1ed5i so v\u1edbi th\u1eddi \u0111i\u1ec3m g\u1eedi y\u00eau c\u1ea7u.',
      });
  }
}

function throwHttpApplicationError(error: unknown): never {
  if (error instanceof EducationPlanRevisionValidationError) {
    throw new BadRequestException({
      code: 'EDUCATION_PLAN_REVISION_REQUEST_INVALID',
      message: 'Th\u00f4ng tin y\u00eau c\u1ea7u \u0111i\u1ec1u ch\u1ec9nh K\u1ebf ho\u1ea1ch gi\u00e1o d\u1ee5c ch\u01b0a h\u1ee3p l\u1ec7.',
    });
  }

  if (error instanceof EducationPlanRevisionForbiddenError) {
    throw new ForbiddenException({
      code: 'EDUCATION_PLAN_REVISION_FORBIDDEN',
      message: 'Kh\u00f4ng c\u00f3 quy\u1ec1n th\u1ef1c hi\u1ec7n thao t\u00e1c n\u00e0y v\u1edbi y\u00eau c\u1ea7u \u0111i\u1ec1u ch\u1ec9nh.',
    });
  }

  if (error instanceof EducationPlanRevisionNotFoundError) {
    throw new NotFoundException({
      code: 'EDUCATION_PLAN_REVISION_NOT_FOUND',
      message: 'Kh\u00f4ng t\u00ecm th\u1ea5y K\u1ebf ho\u1ea1ch ho\u1eb7c y\u00eau c\u1ea7u \u0111i\u1ec1u ch\u1ec9nh ph\u00f9 h\u1ee3p.',
    });
  }

  if (error instanceof EducationPlanRevisionConflictError) {
    throw mapConflict(error);
  }

  throw error;
}

@Controller()
@UseGuards(SessionAuthenticationGuard)
export class EducationPlanRevisionController {
  constructor(private readonly service: EducationPlanRevisionService) {}

  @Post('education-plans/:educationPlanId/revision-requests')
  async createRequest(
    @Req() request: AuthenticatedRequest,
    @Param('educationPlanId') educationPlanId: string,
    @Body() body: CreateEducationPlanRevisionRequestRequest,
  ): Promise<EducationPlanRevisionRequest> {
    try {
      return await this.service.createRequest(
        request.authenticatedPrincipal,
        educationPlanId,
        body,
      );
    } catch (error: unknown) {
      return throwHttpApplicationError(error);
    }
  }

  @Get('education-plans/:educationPlanId/revision-requests')
  async listOwnRequests(
    @Req() request: AuthenticatedRequest,
    @Param('educationPlanId') educationPlanId: string,
  ): Promise<readonly EducationPlanRevisionRequest[]> {
    try {
      return await this.service.listOwnRequests(
        request.authenticatedPrincipal,
        educationPlanId,
      );
    } catch (error: unknown) {
      return throwHttpApplicationError(error);
    }
  }

  @Get('education-plan-revision-requests/pending')
  async listPendingRequests(
    @Req() request: AuthenticatedRequest,
  ): Promise<readonly EducationPlanRevisionPendingItem[]> {
    try {
      return await this.service.listPendingRequests(request.authenticatedPrincipal);
    } catch (error: unknown) {
      return throwHttpApplicationError(error);
    }
  }

  @Post('education-plan-revision-requests/:requestId/decision')
  @HttpCode(HttpStatus.OK)
  async decide(
    @Req() request: AuthenticatedRequest,
    @Param('requestId') requestId: string,
    @Body() body: DecideEducationPlanRevisionRequestRequest,
  ): Promise<EducationPlanRevisionDecisionResult> {
    try {
      return await this.service.decide(
        request.authenticatedPrincipal,
        requestId,
        body,
      );
    } catch (error: unknown) {
      return throwHttpApplicationError(error);
    }
  }
}
