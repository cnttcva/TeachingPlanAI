import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  decryptSecretWithAes256Gcm,
  encryptSecretWithAes256Gcm,
  SecretDecryptionError,
  SecretEncryptionConfigurationError,
} from './aes-256-gcm-secret.js';

const keyA = '11'.repeat(32);
const keyB = '22'.repeat(32);
const associatedData = 'school-unit:00000000-0000-4000-8000-000000000004:provider:GEMINI:v1';

describe('AES-256-GCM secret primitive', () => {
  it('round-trips a secret with authenticated associated data', () => {
    const encrypted = encryptSecretWithAes256Gcm({
      plaintext: 'gemini-secret-value',
      keyHex: keyA,
      associatedData,
    });

    assert.equal(encrypted.algorithm, 'AES-256-GCM');
    assert.equal(encrypted.version, 1);
    assert.notEqual(encrypted.ciphertext, 'gemini-secret-value');

    assert.equal(
      decryptSecretWithAes256Gcm({
        encrypted,
        keyHex: keyA,
        associatedData,
      }),
      'gemini-secret-value',
    );
  });

  it('uses a fresh random IV for every encryption', () => {
    const first = encryptSecretWithAes256Gcm({
      plaintext: 'same-secret',
      keyHex: keyA,
      associatedData,
    });

    const second = encryptSecretWithAes256Gcm({
      plaintext: 'same-secret',
      keyHex: keyA,
      associatedData,
    });

    assert.notEqual(first.iv, second.iv);
    assert.notEqual(first.ciphertext, second.ciphertext);
  });

  it('rejects decryption when associated data changes', () => {
    const encrypted = encryptSecretWithAes256Gcm({
      plaintext: 'gemini-secret-value',
      keyHex: keyA,
      associatedData,
    });

    assert.throws(
      () =>
        decryptSecretWithAes256Gcm({
          encrypted,
          keyHex: keyA,
          associatedData: `${associatedData}:different`,
        }),
      SecretDecryptionError,
    );
  });

  it('rejects decryption with a different encryption key', () => {
    const encrypted = encryptSecretWithAes256Gcm({
      plaintext: 'gemini-secret-value',
      keyHex: keyA,
      associatedData,
    });

    assert.throws(
      () =>
        decryptSecretWithAes256Gcm({
          encrypted,
          keyHex: keyB,
          associatedData,
        }),
      SecretDecryptionError,
    );
  });

  it('rejects malformed key material without exposing the plaintext secret', () => {
    const plaintext = 'secret-that-must-not-appear-in-errors';

    assert.throws(
      () =>
        encryptSecretWithAes256Gcm({
          plaintext,
          keyHex: 'not-a-valid-key',
          associatedData,
        }),
      (error: unknown) => {
        assert.ok(error instanceof SecretEncryptionConfigurationError);
        assert.equal(error.message.includes(plaintext), false);

        return true;
      },
    );
  });

  it('rejects tampered ciphertext', () => {
    const encrypted = encryptSecretWithAes256Gcm({
      plaintext: 'gemini-secret-value',
      keyHex: keyA,
      associatedData,
    });

    const firstCharacter = encrypted.ciphertext.slice(0, 1);
    const replacement = firstCharacter === 'A' ? 'B' : 'A';

    const tampered = {
      ...encrypted,
      ciphertext: replacement + encrypted.ciphertext.slice(1),
    };

    assert.throws(
      () =>
        decryptSecretWithAes256Gcm({
          encrypted: tampered,
          keyHex: keyA,
          associatedData,
        }),
      SecretDecryptionError,
    );
  });
});