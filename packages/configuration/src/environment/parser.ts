import type { z } from 'zod';

import { EnvironmentValidationError } from './errors.js';
import { apiEnvironmentSchema, webEnvironmentSchema, workerEnvironmentSchema } from './schemas.js';
import type { ApplicationScope, EnvironmentSource, EnvironmentValidationIssue } from './types.js';

const sensitiveEnvironmentKeyPattern =
  /(PASSWORD|SECRET|TOKEN|API_KEY|PRIVATE_KEY|CREDENTIAL|DATABASE_URL|REDIS_URL)/i;

export function isSensitiveEnvironmentKey(key: string): boolean {
  return sensitiveEnvironmentKeyPattern.test(key);
}

export function redactEnvironmentValue(key: string, value: unknown): string {
  if (isSensitiveEnvironmentKey(key)) {
    return '[REDACTED]';
  }

  if (value === undefined) {
    return '[UNDEFINED]';
  }

  return String(value);
}

function normalizeIssue(issue: z.core.$ZodIssue): EnvironmentValidationIssue {
  const variable = issue.path.length > 0 ? issue.path.map(String).join('.') : 'environment';

  let message = 'is invalid';

  switch (issue.code) {
    case 'invalid_type':
      message = 'is missing or has an invalid type';
      break;

    case 'too_small':
      message = 'is empty or below the allowed minimum';
      break;

    case 'too_big':
      message = 'is above the allowed maximum';
      break;

    case 'invalid_format':
    case 'custom':
      message = 'has an invalid format';
      break;
  }

  return {
    variable,
    message,
  };
}

function parseEnvironment<TSchema extends z.ZodType>(
  scope: ApplicationScope,
  schema: TSchema,
  source: EnvironmentSource,
): z.output<TSchema> {
  const result = schema.safeParse(source);

  if (!result.success) {
    throw new EnvironmentValidationError(scope, result.error.issues.map(normalizeIssue));
  }

  return result.data;
}

export function parseWebEnvironment(source: EnvironmentSource) {
  return parseEnvironment('web', webEnvironmentSchema, source);
}

export function parseApiEnvironment(source: EnvironmentSource) {
  return parseEnvironment('api', apiEnvironmentSchema, source);
}

export function parseWorkerEnvironment(source: EnvironmentSource) {
  return parseEnvironment('worker', workerEnvironmentSchema, source);
}
