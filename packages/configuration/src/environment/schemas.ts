import { z } from 'zod';

import {
  booleanEnvironmentSchema,
  emailSchema,
  httpUrlSchema,
  nodeEnvironmentSchema,
  portSchema,
  postgresUrlSchema,
  redisUrlSchema,
  requiredStringSchema,
} from './primitives.js';

const infrastructureEnvironmentShape = {
  DATABASE_URL: postgresUrlSchema,
  REDIS_URL: redisUrlSchema,

  MINIO_ENDPOINT: httpUrlSchema,
  MINIO_ROOT_USER: requiredStringSchema,
  MINIO_ROOT_PASSWORD: requiredStringSchema,
  MINIO_REGION: requiredStringSchema,
  MINIO_BUCKET: requiredStringSchema,

  MAIL_HOST: requiredStringSchema,
  MAIL_PORT: portSchema,
  MAIL_SECURE: booleanEnvironmentSchema,
  MAIL_FROM: emailSchema,
} as const;

export const webEnvironmentSchema = z
  .object({
    NODE_ENV: nodeEnvironmentSchema,
    WEB_PORT: portSchema,
    NEXT_PUBLIC_API_BASE_URL: httpUrlSchema,
  })
  .readonly();

export const apiEnvironmentSchema = z
  .object({
    NODE_ENV: nodeEnvironmentSchema,
    API_PORT: portSchema,

    GEMINI_API_KEY: requiredStringSchema.optional(),
    GEMINI_MODEL: requiredStringSchema.default('gemini-3.6-flash'),
    ...infrastructureEnvironmentShape,
  })
  .readonly();

export const workerEnvironmentSchema = z
  .object({
    NODE_ENV: nodeEnvironmentSchema,
    WORKER_PORT: portSchema,
    ...infrastructureEnvironmentShape,
  })
  .readonly();

export type WebEnvironment = z.infer<typeof webEnvironmentSchema>;

export type ApiEnvironment = z.infer<typeof apiEnvironmentSchema>;

export type WorkerEnvironment = z.infer<typeof workerEnvironmentSchema>;
