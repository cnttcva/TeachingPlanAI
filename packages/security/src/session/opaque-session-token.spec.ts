import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  generateOpaqueSessionToken,
  hashOpaqueSessionToken,
  isValidOpaqueSessionToken,
  OPAQUE_SESSION_TOKEN_BYTES,
} from './opaque-session-token';

describe('opaque session token', () => {
  it('generates a canonical Base64URL token backed by exactly 32 random bytes', () => {
    const token = generateOpaqueSessionToken();

    assert.equal(isValidOpaqueSessionToken(token), true);
    assert.equal(Buffer.from(token, 'base64url').length, OPAQUE_SESSION_TOKEN_BYTES);
    assert.equal(Buffer.from(token, 'base64url').toString('base64url'), token);
  });

  it('accepts only canonical 32-byte Base64URL tokens', () => {
    const canonicalToken = 'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA';

    assert.equal(isValidOpaqueSessionToken(canonicalToken), true);
    assert.equal(isValidOpaqueSessionToken(`${canonicalToken}=`), false);
    assert.equal(isValidOpaqueSessionToken('AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA'), false);
    assert.equal(isValidOpaqueSessionToken('not+a+base64url+session+token'), false);
  });

  it('hashes the bearer token with SHA-256 lowercase hexadecimal', () => {
    const token = 'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA';

    assert.equal(
      hashOpaqueSessionToken(token),
      '0f007385b6f9d4b7eeb2748605afe1a984a0a3bfa3f014d09e2a784ce9e5cd1a',
    );
  });

  it('rejects invalid tokens before hashing', () => {
    assert.throws(
      () => hashOpaqueSessionToken('invalid-token'),
      /Opaque session token must be canonical Base64URL for exactly 32 bytes\./,
    );
  });
});
