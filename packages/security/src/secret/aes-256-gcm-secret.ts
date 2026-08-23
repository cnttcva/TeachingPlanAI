import { Buffer } from 'node:buffer';
import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';

const aes256GcmAlgorithm = 'aes-256-gcm';
const aes256GcmKeyByteLength = 32;
const aes256GcmIvByteLength = 12;
const aes256GcmAuthTagByteLength = 16;

const hexKeyPattern = /^[0-9a-fA-F]{64}$/;
const base64UrlPattern = /^[A-Za-z0-9_-]+$/;

export interface EncryptedSecretV1 {
  readonly algorithm: 'AES-256-GCM';
  readonly version: 1;
  readonly ciphertext: string;
  readonly iv: string;
  readonly authTag: string;
}

export class SecretEncryptionConfigurationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SecretEncryptionConfigurationError';
  }
}

export class SecretDecryptionError extends Error {
  constructor() {
    super('Encrypted secret could not be authenticated or decrypted.');
    this.name = 'SecretDecryptionError';
  }
}

function readAes256Key(keyHex: string): Buffer {
  const normalized = keyHex.trim();

  if (!hexKeyPattern.test(normalized)) {
    throw new SecretEncryptionConfigurationError(
      'AES-256-GCM key must contain exactly 64 hexadecimal characters.',
    );
  }

  const key = Buffer.from(normalized, 'hex');

  if (key.length !== aes256GcmKeyByteLength) {
    throw new SecretEncryptionConfigurationError('AES-256-GCM key must contain exactly 32 bytes.');
  }

  return key;
}

function readAssociatedData(value: string): string {
  const normalized = value.trim();

  if (normalized.length === 0) {
    throw new SecretEncryptionConfigurationError('Associated data must not be blank.');
  }

  return normalized;
}

function readPlaintext(value: string): string {
  if (value.trim().length === 0) {
    throw new SecretEncryptionConfigurationError('Secret plaintext must not be blank.');
  }

  return value;
}

function decodeBase64Url(
  value: string,
  label: string,
  expectedByteLength?: number,
): Buffer {
  if (value.length === 0 || !base64UrlPattern.test(value)) {
    throw new SecretDecryptionError();
  }

  const decoded = Buffer.from(value, 'base64url');

  if (expectedByteLength !== undefined && decoded.length !== expectedByteLength) {
    throw new SecretDecryptionError();
  }

  if (decoded.length === 0) {
    throw new SecretDecryptionError();
  }

  void label;

  return decoded;
}

export function encryptSecretWithAes256Gcm(input: {
  readonly plaintext: string;
  readonly keyHex: string;
  readonly associatedData: string;
}): EncryptedSecretV1 {
  const key = readAes256Key(input.keyHex);
  const plaintext = readPlaintext(input.plaintext);
  const associatedData = readAssociatedData(input.associatedData);

  const iv = randomBytes(aes256GcmIvByteLength);

  const cipher = createCipheriv(aes256GcmAlgorithm, key, iv, {
    authTagLength: aes256GcmAuthTagByteLength,
  });

  cipher.setAAD(Buffer.from(associatedData, 'utf8'));

  const ciphertext = Buffer.concat([
    cipher.update(plaintext, 'utf8'),
    cipher.final(),
  ]);

  const authTag = cipher.getAuthTag();

  return {
    algorithm: 'AES-256-GCM',
    version: 1,
    ciphertext: ciphertext.toString('base64url'),
    iv: iv.toString('base64url'),
    authTag: authTag.toString('base64url'),
  };
}

export function decryptSecretWithAes256Gcm(input: {
  readonly encrypted: EncryptedSecretV1;
  readonly keyHex: string;
  readonly associatedData: string;
}): string {
  if (input.encrypted.algorithm !== 'AES-256-GCM' || input.encrypted.version !== 1) {
    throw new SecretDecryptionError();
  }

  const key = readAes256Key(input.keyHex);
  const associatedData = readAssociatedData(input.associatedData);

  const iv = decodeBase64Url(
    input.encrypted.iv,
    'iv',
    aes256GcmIvByteLength,
  );

  const authTag = decodeBase64Url(
    input.encrypted.authTag,
    'authTag',
    aes256GcmAuthTagByteLength,
  );

  const ciphertext = decodeBase64Url(
    input.encrypted.ciphertext,
    'ciphertext',
  );

  try {
    const decipher = createDecipheriv(aes256GcmAlgorithm, key, iv, {
      authTagLength: aes256GcmAuthTagByteLength,
    });

    decipher.setAAD(Buffer.from(associatedData, 'utf8'));
    decipher.setAuthTag(authTag);

    const plaintext = Buffer.concat([
      decipher.update(ciphertext),
      decipher.final(),
    ]);

    return plaintext.toString('utf8');
  } catch {
    throw new SecretDecryptionError();
  }
}