import { ForbiddenException, UnauthorizedException } from '@nestjs/common';
import type { ExecutionContext } from '@nestjs/common';

import type { AuthenticatedPrincipal } from '../application/authenticated-principal';
import {
  AuthenticationForbiddenError,
  AuthenticationUnauthorizedError,
  type SessionResolverService,
} from '../application/session-resolver.service';
import {
  type AuthenticatedRequest,
  SessionAuthenticationGuard,
} from './session-authentication.guard';

describe('SessionAuthenticationGuard', () => {
  const principal: AuthenticatedPrincipal = {
    sessionId: '55555555-5555-4555-8555-555555555555',
    userId: '2773ee33-8bd7-40b2-914d-102ccd18d1c6',
    schoolUnitMembershipId: 'd6bacf66-733f-428f-b2b1-aa8c9c3da706',
    schoolUnitId: '4cca59fe-47d3-4190-ad67-66a2de7df618',
  };

  function createContext(authorization?: string): {
    readonly context: ExecutionContext;
    readonly request: AuthenticatedRequest;
  } {
    const request = {
      headers:
        authorization === undefined
          ? {}
          : {
              authorization,
            },
    } as unknown as AuthenticatedRequest;

    const context = {
      switchToHttp: () => ({
        getRequest: () => request,
      }),
    } as unknown as ExecutionContext;

    return {
      context,
      request,
    };
  }

  function createGuard(): {
    readonly guard: SessionAuthenticationGuard;
    readonly resolve: jest.Mock<
      ReturnType<SessionResolverService['resolve']>,
      Parameters<SessionResolverService['resolve']>
    >;
  } {
    const resolve = jest.fn<
      ReturnType<SessionResolverService['resolve']>,
      Parameters<SessionResolverService['resolve']>
    >();

    const sessionResolverService = {
      resolve,
    } as unknown as SessionResolverService;

    return {
      guard: new SessionAuthenticationGuard(sessionResolverService),
      resolve,
    };
  }

  it('resolves a Bearer token and attaches the authenticated principal to the request', async () => {
    const { guard, resolve } = createGuard();
    const { context, request } = createContext(`Bearer ${'A'.repeat(43)}`);

    resolve.mockResolvedValue(principal);

    await expect(guard.canActivate(context)).resolves.toBe(true);

    expect(resolve).toHaveBeenCalledWith('A'.repeat(43));

    expect(resolve).toHaveBeenCalledTimes(1);
    expect(request.authenticatedPrincipal).toBe(principal);
  });

  it('returns 401 before session resolution when Authorization is missing', async () => {
    const { guard, resolve } = createGuard();
    const { context } = createContext();

    let capturedError: unknown;

    try {
      await guard.canActivate(context);
    } catch (error: unknown) {
      capturedError = error;
    }

    expect(capturedError).toBeInstanceOf(UnauthorizedException);

    const unauthorized = capturedError as UnauthorizedException;

    expect(unauthorized.getStatus()).toBe(401);

    expect(unauthorized.getResponse()).toEqual({
      code: 'AUTHENTICATION_REQUIRED',
      message: 'Authentication is required.',
    });

    expect(resolve).not.toHaveBeenCalled();
  });

  it('returns 401 before session resolution when Authorization does not use Bearer syntax', async () => {
    const { guard, resolve } = createGuard();
    const { context } = createContext('Basic abc');

    await expect(guard.canActivate(context)).rejects.toBeInstanceOf(UnauthorizedException);

    expect(resolve).not.toHaveBeenCalled();
  });

  it('forwards a syntactically valid Bearer value to SessionResolverService and maps unauthorized sessions to 401', async () => {
    const { guard, resolve } = createGuard();
    const { context } = createContext('Bearer noncanonical-token');

    resolve.mockRejectedValue(new AuthenticationUnauthorizedError());

    let capturedError: unknown;

    try {
      await guard.canActivate(context);
    } catch (error: unknown) {
      capturedError = error;
    }

    expect(resolve).toHaveBeenCalledWith('noncanonical-token');

    expect(capturedError).toBeInstanceOf(UnauthorizedException);

    const unauthorized = capturedError as UnauthorizedException;

    expect(unauthorized.getStatus()).toBe(401);

    expect(unauthorized.getResponse()).toEqual({
      code: 'AUTHENTICATION_REQUIRED',
      message: 'Authentication is required.',
    });
  });

  it('maps a forbidden authenticated principal to HTTP 403', async () => {
    const { guard, resolve } = createGuard();
    const { context } = createContext(`Bearer ${'A'.repeat(43)}`);

    resolve.mockRejectedValue(new AuthenticationForbiddenError());

    let capturedError: unknown;

    try {
      await guard.canActivate(context);
    } catch (error: unknown) {
      capturedError = error;
    }

    expect(capturedError).toBeInstanceOf(ForbiddenException);

    const forbidden = capturedError as ForbiddenException;

    expect(forbidden.getStatus()).toBe(403);

    expect(forbidden.getResponse()).toEqual({
      code: 'AUTHENTICATION_FORBIDDEN',
      message: 'Authenticated principal is not allowed to access the application.',
    });
  });

  it('does not hide unexpected session infrastructure failures', async () => {
    const { guard, resolve } = createGuard();
    const { context } = createContext(`Bearer ${'A'.repeat(43)}`);

    const infrastructureError = new Error('Database unavailable.');

    resolve.mockRejectedValue(infrastructureError);

    await expect(guard.canActivate(context)).rejects.toBe(infrastructureError);
  });
});
