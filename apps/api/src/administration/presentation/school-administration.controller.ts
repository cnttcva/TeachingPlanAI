import type {
  SchoolAdministrationSubjectGroupOptions,
  SchoolAdministrationWorkspace,
} from '@teaching-plan-ai/contracts';
import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  ForbiddenException,
  Get,
  NotFoundException,
  Param,
  Patch,
  Post,
  Put,
  Req,
  UseGuards,
} from '@nestjs/common';

import type { AuthenticatedPrincipal } from '../../authentication/application/authenticated-principal';
import { SessionAuthenticationGuard } from '../../authentication/presentation/session-authentication.guard';
// eslint-disable-next-line @typescript-eslint/consistent-type-imports -- NestJS dependency injection requires the runtime class.
import {
  SchoolAdministrationConflictError,
  SchoolAdministrationForbiddenError,
  SchoolAdministrationNotFoundError,
  SchoolAdministrationService,
  SchoolAdministrationValidationError,
} from '../application/school-administration.service';

interface AuthenticatedAdministrationRequest {
  readonly authenticatedPrincipal: AuthenticatedPrincipal;
}

async function mapAdministrationError<T>(operation: () => Promise<T>): Promise<T> {
  try {
    return await operation();
  } catch (error) {
    if (error instanceof SchoolAdministrationValidationError) {
      throw new BadRequestException(error.message);
    }

    if (error instanceof SchoolAdministrationForbiddenError) {
      throw new ForbiddenException(error.message);
    }

    if (error instanceof SchoolAdministrationNotFoundError) {
      throw new NotFoundException(error.message);
    }

    if (error instanceof SchoolAdministrationConflictError) {
      throw new ConflictException(error.message);
    }

    throw error;
  }
}

@Controller('administration')
@UseGuards(SessionAuthenticationGuard)
export class SchoolAdministrationController {
  constructor(private readonly service: SchoolAdministrationService) {}

  @Get('workspace')
  getWorkspace(
    @Req() request: AuthenticatedAdministrationRequest,
  ): Promise<SchoolAdministrationWorkspace> {
    return mapAdministrationError(() =>
      this.service.getWorkspace(request.authenticatedPrincipal),
    );
  }

  @Get('subject-groups/options')
  getSubjectGroupOptions(
    @Req() request: AuthenticatedAdministrationRequest,
  ): Promise<SchoolAdministrationSubjectGroupOptions> {
    return mapAdministrationError(() =>
      this.service.getSubjectGroupOptions(request.authenticatedPrincipal),
    );
  }

  @Post('members')
  createMember(
    @Req() request: AuthenticatedAdministrationRequest,
    @Body() body: unknown,
  ): Promise<SchoolAdministrationWorkspace> {
    return mapAdministrationError(() =>
      this.service.createMember(request.authenticatedPrincipal, body),
    );
  }

  @Patch('members/:membershipId/identity')
  updateMemberIdentity(
    @Req() request: AuthenticatedAdministrationRequest,
    @Param('membershipId') membershipId: string,
    @Body() body: unknown,
  ): Promise<SchoolAdministrationWorkspace> {
    return mapAdministrationError(() =>
      this.service.updateMemberIdentity(request.authenticatedPrincipal, membershipId, body),
    );
  }

  @Post('members/:membershipId/reset-password')
  resetMemberPassword(
    @Req() request: AuthenticatedAdministrationRequest,
    @Param('membershipId') membershipId: string,
    @Body() body: unknown,
  ): Promise<SchoolAdministrationWorkspace> {
    return mapAdministrationError(() =>
      this.service.resetMemberPassword(request.authenticatedPrincipal, membershipId, body),
    );
  }

  @Patch('members/:membershipId/status')
  updateMembershipStatus(
    @Req() request: AuthenticatedAdministrationRequest,
    @Param('membershipId') membershipId: string,
    @Body() body: unknown,
  ): Promise<SchoolAdministrationWorkspace> {
    return mapAdministrationError(() =>
      this.service.updateMembershipStatus(
        request.authenticatedPrincipal,
        membershipId,
        body,
      ),
    );
  }

  @Put('members/:membershipId/roles')
  replaceMemberRoles(
    @Req() request: AuthenticatedAdministrationRequest,
    @Param('membershipId') membershipId: string,
    @Body() body: unknown,
  ): Promise<SchoolAdministrationWorkspace> {
    return mapAdministrationError(() =>
      this.service.replaceMemberRoles(
        request.authenticatedPrincipal,
        membershipId,
        body,
      ),
    );
  }

  @Put('members/:membershipId/subject-group')
  assignMemberSubjectGroup(
    @Req() request: AuthenticatedAdministrationRequest,
    @Param('membershipId') membershipId: string,
    @Body() body: unknown,
  ): Promise<SchoolAdministrationWorkspace> {
    return mapAdministrationError(() =>
      this.service.assignMemberSubjectGroup(
        request.authenticatedPrincipal,
        membershipId,
        body,
      ),
    );
  }

  @Post('subject-groups')
  createSubjectGroup(
    @Req() request: AuthenticatedAdministrationRequest,
    @Body() body: unknown,
  ): Promise<SchoolAdministrationWorkspace> {
    return mapAdministrationError(() =>
      this.service.createSubjectGroup(request.authenticatedPrincipal, body),
    );
  }

  @Patch('subject-groups/:subjectGroupId')
  updateSubjectGroup(
    @Req() request: AuthenticatedAdministrationRequest,
    @Param('subjectGroupId') subjectGroupId: string,
    @Body() body: unknown,
  ): Promise<SchoolAdministrationWorkspace> {
    return mapAdministrationError(() =>
      this.service.updateSubjectGroup(
        request.authenticatedPrincipal,
        subjectGroupId,
        body,
      ),
    );
  }
}