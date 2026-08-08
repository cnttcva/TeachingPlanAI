import {
  BadRequestException,
  Body,
  Controller,
  ForbiddenException,
  Headers,
  HttpCode,
  Post,
  UnauthorizedException,
} from '@nestjs/common';

import type { LoginRequest, LoginResult } from '../application/login.service';
// eslint-disable-next-line @typescript-eslint/consistent-type-imports -- NestJS dependency injection requires the runtime class.
import {
  LoginForbiddenError,
  LoginService,
  LoginUnauthorizedError,
} from '../application/login.service';
// eslint-disable-next-line @typescript-eslint/consistent-type-imports -- NestJS dependency injection requires the runtime class.
import { LogoutService } from '../application/logout.service';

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

function throwAuthenticationRequired(): never {
  throw new UnauthorizedException({
    code: 'AUTHENTICATION_REQUIRED',
    message: 'Authentication is required.',
  });
}

function parseBearerToken(authorization: string | undefined): string {
  if (typeof authorization !== 'string') {
    throwAuthenticationRequired();
  }

  const match = /^Bearer ([^\s]+)$/i.exec(authorization);

  if (match === null || match[1] === undefined) {
    throwAuthenticationRequired();
  }

  return match[1];
}

@Controller('authentication')
export class AuthenticationController {
  constructor(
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

  @Post('logout')
  @HttpCode(204)
  async logout(@Headers('authorization') authorization: string | undefined): Promise<void> {
    const sessionToken = parseBearerToken(authorization);

    await this.logoutService.logout(sessionToken);
  }
}
