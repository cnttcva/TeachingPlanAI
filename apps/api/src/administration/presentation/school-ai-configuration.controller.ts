import type {
  SchoolAiConfiguration,
} from '@teaching-plan-ai/contracts';
import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  ForbiddenException,
  Get,
  Put,
  Req,
  ServiceUnavailableException,
  UseGuards,
} from '@nestjs/common';

import type { AuthenticatedPrincipal } from '../../authentication/application/authenticated-principal';
import { SessionAuthenticationGuard } from '../../authentication/presentation/session-authentication.guard';
// eslint-disable-next-line @typescript-eslint/consistent-type-imports -- NestJS dependency injection requires the runtime class.
import {
  SchoolAiConfigurationConflictError,
  SchoolAiConfigurationForbiddenError,
  SchoolAiConfigurationService,
  SchoolAiConfigurationUnavailableError,
  SchoolAiConfigurationValidationError,
} from '../application/school-ai-configuration.service';

interface AuthenticatedSchoolAiConfigurationRequest {
  readonly authenticatedPrincipal: AuthenticatedPrincipal;
}

async function mapSchoolAiConfigurationError<T>(
  operation: () => Promise<T>,
): Promise<T> {
  try {
    return await operation();
  } catch (error) {
    if (
      error instanceof
      SchoolAiConfigurationValidationError
    ) {
      throw new BadRequestException(error.message);
    }

    if (
      error instanceof
      SchoolAiConfigurationForbiddenError
    ) {
      throw new ForbiddenException(error.message);
    }

    if (
      error instanceof
      SchoolAiConfigurationConflictError
    ) {
      throw new ConflictException(error.message);
    }

    if (
      error instanceof
      SchoolAiConfigurationUnavailableError
    ) {
      throw new ServiceUnavailableException(
        error.message,
      );
    }

    throw error;
  }
}

@Controller('administration/ai-configuration')
@UseGuards(SessionAuthenticationGuard)
export class SchoolAiConfigurationController {
  constructor(
    private readonly service:
      SchoolAiConfigurationService,
  ) {}

  @Get()
  getConfiguration(
    @Req()
    request: AuthenticatedSchoolAiConfigurationRequest,
  ): Promise<SchoolAiConfiguration> {
    return mapSchoolAiConfigurationError(() =>
      this.service.getConfiguration(
        request.authenticatedPrincipal,
      ),
    );
  }

  @Put()
  updateConfiguration(
    @Req()
    request: AuthenticatedSchoolAiConfigurationRequest,
    @Body() body: unknown,
  ): Promise<SchoolAiConfiguration> {
    return mapSchoolAiConfigurationError(() =>
      this.service.updateConfiguration(
        request.authenticatedPrincipal,
        body,
      ),
    );
  }
}