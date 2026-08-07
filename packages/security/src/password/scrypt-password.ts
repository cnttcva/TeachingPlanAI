import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';

export const SCRYPT_PASSWORD_PARAMETERS = {
  version: 1,
  N: 131_072,
  r: 8,
  p: 1,
  saltLength: 16,
  derivedKeyLength: 64,
  maxmem: 268_435_456,
} as const;

const PASSWORD_MAX_BYTES = 1_024;

interface ParsedScryptPasswordHash {
  readonly salt: Buffer;
  readonly derivedKey: Buffer;
}

function hasValidPasswordLength(password: string): boolean {
  const byteLength = Buffer.byteLength(password, 'utf8');

  return byteLength > 0 && byteLength <= PASSWORD_MAX_BYTES;
}

function assertHashablePassword(password: string): void {
  if (!hasValidPasswordLength(password)) {
    throw new Error('Password must contain between 1 and 1024 UTF-8 bytes.');
  }
}

function deriveKey(password: string, salt: Buffer): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(
      password,
      salt,
      SCRYPT_PASSWORD_PARAMETERS.derivedKeyLength,
      {
        N: SCRYPT_PASSWORD_PARAMETERS.N,
        r: SCRYPT_PASSWORD_PARAMETERS.r,
        p: SCRYPT_PASSWORD_PARAMETERS.p,
        maxmem: SCRYPT_PASSWORD_PARAMETERS.maxmem,
      },
      (error, derivedKey) => {
        if (error) {
          reject(error);
          return;
        }

        resolve(derivedKey);
      },
    );
  });
}

function decodeCanonicalBase64Url(value: string, expectedLength: number): Buffer | null {
  if (!/^[A-Za-z0-9_-]+$/.test(value)) {
    return null;
  }

  const decoded = Buffer.from(value, 'base64url');

  if (decoded.length !== expectedLength || decoded.toString('base64url') !== value) {
    return null;
  }

  return decoded;
}

function parseScryptPasswordHash(encodedHash: string): ParsedScryptPasswordHash | null {
  const segments = encodedHash.split('$');

  if (segments.length !== 7) {
    return null;
  }

  const [algorithm, version, N, r, p, saltEncoded, derivedKeyEncoded] = segments;

  if (
    algorithm !== 'scrypt' ||
    version !== `v=${SCRYPT_PASSWORD_PARAMETERS.version}` ||
    N !== `N=${SCRYPT_PASSWORD_PARAMETERS.N}` ||
    r !== `r=${SCRYPT_PASSWORD_PARAMETERS.r}` ||
    p !== `p=${SCRYPT_PASSWORD_PARAMETERS.p}` ||
    saltEncoded === undefined ||
    derivedKeyEncoded === undefined
  ) {
    return null;
  }

  const salt = decodeCanonicalBase64Url(saltEncoded, SCRYPT_PASSWORD_PARAMETERS.saltLength);

  const derivedKey = decodeCanonicalBase64Url(
    derivedKeyEncoded,
    SCRYPT_PASSWORD_PARAMETERS.derivedKeyLength,
  );

  if (salt === null || derivedKey === null) {
    return null;
  }

  return {
    salt,
    derivedKey,
  };
}

export async function hashPasswordWithScrypt(password: string): Promise<string> {
  assertHashablePassword(password);

  const salt = randomBytes(SCRYPT_PASSWORD_PARAMETERS.saltLength);
  const derivedKey = await deriveKey(password, salt);

  return [
    'scrypt',
    `v=${SCRYPT_PASSWORD_PARAMETERS.version}`,
    `N=${SCRYPT_PASSWORD_PARAMETERS.N}`,
    `r=${SCRYPT_PASSWORD_PARAMETERS.r}`,
    `p=${SCRYPT_PASSWORD_PARAMETERS.p}`,
    salt.toString('base64url'),
    derivedKey.toString('base64url'),
  ].join('$');
}

export async function verifyPasswordWithScrypt(
  password: string,
  encodedHash: string,
): Promise<boolean> {
  if (!hasValidPasswordLength(password)) {
    return false;
  }

  const parsedHash = parseScryptPasswordHash(encodedHash);

  if (parsedHash === null) {
    return false;
  }

  const candidateDerivedKey = await deriveKey(password, parsedHash.salt);

  return timingSafeEqual(candidateDerivedKey, parsedHash.derivedKey);
}
