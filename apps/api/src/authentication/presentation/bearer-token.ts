import { UnauthorizedException } from '@nestjs/common';

function throwAuthenticationRequired(): never {
  throw new UnauthorizedException({
    code: 'AUTHENTICATION_REQUIRED',
    message: 'Authentication is required.',
  });
}

/**
 * Parses only the HTTP Authorization scheme.
 *
 * Opaque-token validity and session existence are intentionally delegated to
 * SessionResolverService rather than being decided at the HTTP syntax layer.
 */
export function parseBearerToken(authorization: string | undefined): string {
  if (typeof authorization !== 'string') {
    throwAuthenticationRequired();
  }

  const match = /^Bearer ([^\s]+)$/i.exec(authorization);

  if (match === null || match[1] === undefined) {
    throwAuthenticationRequired();
  }

  return match[1];
}
