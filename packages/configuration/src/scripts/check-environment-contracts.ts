import {
  EnvironmentValidationError,
  parseApiEnvironment,
  parseWebEnvironment,
  parseWorkerEnvironment,
  redactEnvironmentValue,
} from '../index.js';

const infrastructureEnvironment = {
  DATABASE_URL: 'postgresql://development_user:database-secret@127.0.0.1:5432/teaching_plan_ai',
  REDIS_URL: 'redis://:redis-secret@127.0.0.1:6379/0',

  MINIO_ENDPOINT: 'http://127.0.0.1:9000',
  MINIO_ROOT_USER: 'development-user',
  MINIO_ROOT_PASSWORD: 'object-storage-secret',
  MINIO_REGION: 'us-east-1',
  MINIO_BUCKET: 'teaching-plan-ai-dev',

  MAIL_HOST: '127.0.0.1',
  MAIL_PORT: '1025',
  MAIL_SECURE: 'false',
  MAIL_FROM: 'no-reply@teaching-plan-ai.local',
} as const;

const webEnvironment = parseWebEnvironment({
  NODE_ENV: 'development',
  WEB_PORT: '3000',
  NEXT_PUBLIC_API_BASE_URL: 'http://127.0.0.1:3001',
});

if (webEnvironment.WEB_PORT !== 3000 || webEnvironment.NODE_ENV !== 'development') {
  throw new Error('Web environment parsing failed.');
}

const apiEnvironment = parseApiEnvironment({
  NODE_ENV: 'development',
  API_PORT: '3001',
  ...infrastructureEnvironment,
});

if (apiEnvironment.API_PORT !== 3001 || apiEnvironment.MAIL_SECURE !== false) {
  throw new Error('API environment parsing failed.');
}

if (
  apiEnvironment.GEMINI_API_KEY !== undefined ||
  apiEnvironment.AI_CREDENTIAL_ENCRYPTION_KEY !== undefined ||
  apiEnvironment.GEMINI_MODEL !== 'gemini-3.6-flash'
) {
  throw new Error('API Gemini optional/default environment parsing failed.');
}

const apiEnvironmentWithGemini = parseApiEnvironment({
  NODE_ENV: 'development',
  API_PORT: '3001',
  ...infrastructureEnvironment,
  GEMINI_API_KEY: 'development-gemini-key',
  GEMINI_MODEL: 'gemini-3.6-flash',
});

if (
  apiEnvironmentWithGemini.GEMINI_API_KEY !== 'development-gemini-key' ||
  apiEnvironmentWithGemini.GEMINI_MODEL !== 'gemini-3.6-flash'
) {
  throw new Error('API Gemini configured environment parsing failed.');
}

const apiEnvironmentWithCredentialEncryptionKey = parseApiEnvironment({
  NODE_ENV: 'development',
  API_PORT: '3001',
  ...infrastructureEnvironment,
  AI_CREDENTIAL_ENCRYPTION_KEY: '11'.repeat(32),
});

if (
  apiEnvironmentWithCredentialEncryptionKey.AI_CREDENTIAL_ENCRYPTION_KEY !==
  '11'.repeat(32)
) {
  throw new Error('API credential encryption key parsing failed.');
}

try {
  parseApiEnvironment({
    NODE_ENV: 'development',
    API_PORT: '3001',
    ...infrastructureEnvironment,
    AI_CREDENTIAL_ENCRYPTION_KEY: 'not-a-valid-aes-key',
  });

  throw new Error('Invalid AI credential encryption key was not rejected.');
} catch (error: unknown) {
  if (!(error instanceof EnvironmentValidationError)) {
    throw error;
  }

  if (!error.message.includes('AI_CREDENTIAL_ENCRYPTION_KEY')) {
    throw new Error(
      'Validation error does not identify AI_CREDENTIAL_ENCRYPTION_KEY.',
    );
  }
}
const productionApiEnvironment = parseApiEnvironment({
  NODE_ENV: 'production',
  PORT: '8080',
  DATABASE_URL: infrastructureEnvironment.DATABASE_URL,
});

if (
  productionApiEnvironment.PORT !== 8080 ||
  productionApiEnvironment.API_PORT !== undefined ||
  productionApiEnvironment.REDIS_URL !== undefined ||
  productionApiEnvironment.MINIO_ENDPOINT !== undefined ||
  productionApiEnvironment.MAIL_HOST !== undefined
) {
  throw new Error('Production-minimal API environment parsing failed.');
}
const workerEnvironment = parseWorkerEnvironment({
  NODE_ENV: 'development',
  WORKER_PORT: '3002',
  ...infrastructureEnvironment,
});

if (workerEnvironment.WORKER_PORT !== 3002 || workerEnvironment.MAIL_PORT !== 1025) {
  throw new Error('Worker environment parsing failed.');
}

const invalidApiEnvironment = {
  NODE_ENV: 'development',
  API_PORT: '3001',
  ...infrastructureEnvironment,
  DATABASE_URL: undefined,
};

try {
  parseApiEnvironment(invalidApiEnvironment);

  throw new Error('Missing DATABASE_URL was not rejected.');
} catch (error: unknown) {
  if (!(error instanceof EnvironmentValidationError)) {
    throw error;
  }

  if (!error.message.includes('DATABASE_URL')) {
    throw new Error('Validation error does not identify DATABASE_URL.');
  }

  for (const secret of ['database-secret', 'redis-secret', 'object-storage-secret']) {
    if (error.message.includes(secret)) {
      throw new Error('Validation error exposed a secret value.');
    }
  }
}

if (redactEnvironmentValue('MINIO_ROOT_PASSWORD', 'object-storage-secret') !== '[REDACTED]') {
  throw new Error('Secret redaction failed.');
}

if (redactEnvironmentValue('GEMINI_API_KEY', 'development-gemini-key') !== '[REDACTED]') {
  throw new Error('Gemini API key redaction failed.');
}

if (
  redactEnvironmentValue(
    'AI_CREDENTIAL_ENCRYPTION_KEY',
    '11'.repeat(32),
  ) !== '[REDACTED]'
) {
  throw new Error('AI credential encryption key redaction failed.');
}
if (redactEnvironmentValue('API_PORT', 3001) !== '3001') {
  throw new Error('Non-sensitive environment redaction failed.');
}

console.log('[OK] Web environment contract hợp lệ.');
console.log('[OK] API environment contract hợp lệ.');
console.log('[OK] Worker environment contract hợp lệ.');
console.log('[OK] Thiếu biến bắt buộc bị từ chối.');
console.log('[OK] Thông báo validation không chứa secret.');
console.log('[OK] Secret redaction hoạt động.');
