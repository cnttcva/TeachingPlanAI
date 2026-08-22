import type { ApiEnvironment } from '@teaching-plan-ai/configuration';

export const API_LISTEN_HOST = '0.0.0.0' as const;

type ApiListenEnvironment = Pick<ApiEnvironment, 'NODE_ENV' | 'PORT' | 'API_PORT'>;

export function resolveApiListenPort(environment: ApiListenEnvironment): number {
  const port =
    environment.NODE_ENV === 'production'
      ? (environment.PORT ?? environment.API_PORT)
      : (environment.API_PORT ?? environment.PORT);

  if (port === undefined) {
    throw new Error(
      'API listen port is not configured. Set PORT in production or API_PORT for local development.',
    );
  }

  return port;
}
