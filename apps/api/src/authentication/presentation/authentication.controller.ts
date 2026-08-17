import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  ForbiddenException,
  Headers,
  HttpCode,
  Post,
  Req,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';

import type { ChangePasswordRequest } from '../application/change-password.service';
// eslint-disable-next-line @typescript-eslint/consistent-type-imports -- NestJS dependency injection requires the runtime class.
import {
  ChangePasswordConflictError,
  ChangePasswordService,
  ChangePasswordUnauthorizedError,
  ChangePasswordValidationError,
} from '../application/change-password.service';
import type { LoginRequest, LoginResult } from '../application/login.service';
// eslint-disable-next-line @typescript-eslint/consistent-type-imports -- NestJS dependency injection requires the runtime class.
import {
  LoginForbiddenError,
  LoginService,
  LoginUnauthorizedError,
} from '../application/login.service';
// eslint-disable-next-line @typescript-eslint/consistent-type-imports -- NestJS dependency injection requires the runtime class.
import { LogoutService } from '../application/logout.service';
import { parseBearerToken } from './bearer-token';
import type { AuthenticatedRequest } from './session-authentication.guard';
import { SessionAuthenticationGuard } from './session-authentication.guard';

function parseChangePasswordRequestBody(body: unknown): ChangePasswordRequest {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    throwInvalidChangePasswordRequest();
  }

  const candidate = body as Record<string, unknown>;

  if (
    typeof candidate.currentPassword !== 'string' ||
    typeof candidate.newPassword !== 'string' ||
    typeof candidate.confirmPassword !== 'string'
  ) {
    throwInvalidChangePasswordRequest();
  }

  return {
    currentPassword: candidate.currentPassword,
    newPassword: candidate.newPassword,
    confirmPassword: candidate.confirmPassword,
  };
}

function throwInvalidChangePasswordRequest(): never {
  throw new BadRequestException({
    code: 'AUTHENTICATION_CHANGE_PASSWORD_REQUEST_INVALID',
    message: 'currentPassword, newPassword, and confirmPassword must be strings.',
  });
}

function parseLoginRequestBody(body: unknown): LoginRequest {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    throwInvalidLoginRequest();
  }

  const candidate = body as Record<string, unknown>;

  if (
    typeof candidate.email !== 'string' ||
    typeof candidate.password !== 'string' ||
    typeof candidate.schoolUnitCode !== 'string'
  ) {
    throwInvalidLoginRequest();
  }

  return {
    email: candidate.email,
    password: candidate.password,
    schoolUnitCode: candidate.schoolUnitCode,
  };
}

function throwInvalidLoginRequest(): never {
  throw new BadRequestException({
    code: 'AUTHENTICATION_LOGIN_REQUEST_INVALID',
    message: 'email, password, and schoolUnitCode must be strings.',
  });
}

@Controller('authentication')
export class AuthenticationController {
  constructor(
    private readonly changePasswordService: ChangePasswordService,
    private readonly loginService: LoginService,
    private readonly logoutService: LogoutService,
  ) {}

  @Post('login')
  @HttpCode(200)
  async login(@Body() body: unknown): Promise<LoginResult> {
    const request = parseLoginRequestBody(body);

    try {
      return await this.loginService.login(request);
    } catch (error: unknown) {
      if (error instanceof LoginUnauthorizedError) {
        throw new UnauthorizedException({
          code: 'AUTHENTICATION_INVALID_CREDENTIALS',
          message: error.message,
        });
      }

      if (error instanceof LoginForbiddenError) {
        throw new ForbiddenException({
          code: 'AUTHENTICATION_FORBIDDEN',
          message: error.message,
        });
      }

      throw error;
    }
  }

  @Post('change-password')
  @UseGuards(SessionAuthenticationGuard)
  @HttpCode(204)
  async changePassword(
    @Req() request: AuthenticatedRequest,
    @Body() body: unknown,
  ): Promise<void> {
    const changePasswordRequest = parseChangePasswordRequestBody(body);

    try {
      await this.changePasswordService.changePassword(
        request.authenticatedPrincipal,
        changePasswordRequest,
      );
    } catch (error: unknown) {
      if (error instanceof ChangePasswordValidationError) {
        throw new BadRequestException({
          code: 'AUTHENTICATION_CHANGE_PASSWORD_REQUEST_INVALID',
          message: error.message,
        });
      }

      if (error instanceof ChangePasswordUnauthorizedError) {
        throw new UnauthorizedException({
          code: 'AUTHENTICATION_CURRENT_PASSWORD_INVALID',
          message: error.message,
        });
      }

      if (error instanceof ChangePasswordConflictError) {
        throw new ConflictException({
          code: 'AUTHENTICATION_CREDENTIAL_CONFLICT',
          message: error.message,
        });
      }

      throw error;
    }
  }

  @Post('logout')
  @HttpCode(204)
  async logout(
    @Headers('authorization')
    authorization: string | undefined,
  ): Promise<void> {
    const sessionToken = parseBearerToken(authorization);

    await this.logoutService.logout(sessionToken);
  }
}
