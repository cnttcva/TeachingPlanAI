import { createHash, randomBytes } from 'node:crypto';

export const OPAQUE_SESSION_TOKEN_BYTES = 32 as const;

const OPAQUE_SESSION_TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/;

export function isValidOpaqueSessionToken(token: string): boolean {
  if (!OPAQUE_SESSION_TOKEN_PATTERN.test(token)) {
    return false;
  }

  const decodedToken = Buffer.from(token, 'base64url');

  return (
    decodedToken.length === OPAQUE_SESSION_TOKEN_BYTES &&
    decodedToken.toString('base64url') === token
  );
}

export function generateOpaqueSessionToken(): string {
  return randomBytes(OPAQUE_SESSION_TOKEN_BYTES).toString('base64url');
}

export function hashOpaqueSessionToken(token: string): string {
  if (!isValidOpaqueSessionToken(token)) {
    throw new Error('Opaque session token must be canonical Base64URL for exactly 32 bytes.');
  }

  return createHash('sha256').update(token, 'utf8').digest('hex');
}
