import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  hashPasswordWithScrypt,
  SCRYPT_PASSWORD_PARAMETERS,
  verifyPasswordWithScrypt,
} from './scrypt-password.js';

describe('scrypt password primitive', () => {
  it('creates a versioned hash and verifies the password', async () => {
    const password = 'Development password with sufficient entropy';
    const encodedHash = await hashPasswordWithScrypt(password);

    assert.match(
      encodedHash,
      /^scrypt\$v=1\$N=131072\$r=8\$p=1\$[A-Za-z0-9_-]{22}\$[A-Za-z0-9_-]{86}$/,
    );

    assert.equal(await verifyPasswordWithScrypt(password, encodedHash), true);
    assert.equal(await verifyPasswordWithScrypt('Incorrect password', encodedHash), false);
  });

  it('uses a random salt for every hash', async () => {
    const password = 'The same development password';

    const firstHash = await hashPasswordWithScrypt(password);
    const secondHash = await hashPasswordWithScrypt(password);

    assert.notEqual(firstHash, secondHash);
    assert.equal(await verifyPasswordWithScrypt(password, firstHash), true);
    assert.equal(await verifyPasswordWithScrypt(password, secondHash), true);
  });

  it('rejects malformed hashes and unsupported parameters', async () => {
    assert.equal(await verifyPasswordWithScrypt('password', 'invalid-hash'), false);

    assert.equal(
      await verifyPasswordWithScrypt(
        'password',
        'scrypt$v=1$N=16384$r=8$p=1$AAAAAAAAAAAAAAAAAAAAAA$' +
          'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA',
      ),
      false,
    );
  });

  it('locks the approved scrypt parameters', () => {
    assert.deepEqual(SCRYPT_PASSWORD_PARAMETERS, {
      version: 1,
      N: 131_072,
      r: 8,
      p: 1,
      saltLength: 16,
      derivedKeyLength: 64,
      maxmem: 268_435_456,
    });
  });

  it('rejects empty and oversized passwords', async () => {
    await assert.rejects(
      hashPasswordWithScrypt(''),
      /Password must contain between 1 and 1024 UTF-8 bytes/,
    );

    await assert.rejects(
      hashPasswordWithScrypt('a'.repeat(1_025)),
      /Password must contain between 1 and 1024 UTF-8 bytes/,
    );
  });
});
