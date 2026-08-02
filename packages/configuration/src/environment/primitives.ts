import { z } from 'zod';

export const nodeEnvironmentSchema = z.enum(['development', 'test', 'production']);

export const portSchema = z.coerce.number().int().min(1).max(65_535);

export const requiredStringSchema = z.string().trim().min(1);

export const httpUrlSchema = z
  .string()
  .url()
  .refine((value) => value.startsWith('http://') || value.startsWith('https://'), {
    message: 'must use the HTTP or HTTPS protocol',
  });

export const postgresUrlSchema = z
  .string()
  .url()
  .refine((value) => value.startsWith('postgres://') || value.startsWith('postgresql://'), {
    message: 'must use a PostgreSQL protocol',
  });

export const redisUrlSchema = z
  .string()
  .url()
  .refine((value) => value.startsWith('redis://') || value.startsWith('rediss://'), {
    message: 'must use a Redis protocol',
  });

export const emailSchema = z.string().trim().email();

export const booleanEnvironmentSchema = z
  .enum(['true', 'false'])
  .transform((value) => value === 'true');
