import { ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common';
import type { CanActivate, ExecutionContext } from '@nestjs/common';
import type { Request } from 'express';

import type { AuthenticatedPrincipal } from '../application/authenticated-principal';
// eslint-disable-next-line @typescript-eslint/consistent-type-imports -- NestJS dependency injection requires the runtime class.
import {
  AuthenticationForbiddenError,
  AuthenticationUnauthorizedError,
  SessionResolverService,
} from '../application/session-resolver.service';
import { parseBearerToken } from './bearer-token';

export interface AuthenticatedRequest extends Request {
  authenticatedPrincipal: AuthenticatedPrincipal;
}

@Injectable()
export class SessionAuthenticationGuard implements CanActivate {
  constructor(private readonly sessionResolverService: SessionResolverService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();

    const sessionToken = parseBearerToken(request.headers.authorization);

    try {
      request.authenticatedPrincipal = await this.sessionResolverService.resolve(sessionToken);

      return true;
    } catch (error: unknown) {
      if (error instanceof AuthenticationUnauthorizedError) {
        throw new UnauthorizedException({
          code: 'AUTHENTICATION_REQUIRED',
          message: error.message,
        });
      }

      if (error instanceof AuthenticationForbiddenError) {
        throw new ForbiddenException({
          code: 'AUTHENTICATION_FORBIDDEN',
          message: error.message,
        });
      }

      throw error;
    }
  }
}
