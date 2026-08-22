import { API_LISTEN_HOST, resolveApiListenPort } from './api-listen-options';

describe('API listen options', () => {
  it('binds on all interfaces for hosted runtimes', () => {
    expect(API_LISTEN_HOST).toBe('0.0.0.0');
  });

  it('prefers provider PORT in production when both ports are present', () => {
    expect(
      resolveApiListenPort({
        NODE_ENV: 'production',
        PORT: 8080,
        API_PORT: 3001,
      }),
    ).toBe(8080);
  });

  it('falls back to API_PORT in production when provider PORT is absent', () => {
    expect(
      resolveApiListenPort({
        NODE_ENV: 'production',
        API_PORT: 3001,
      }),
    ).toBe(3001);
  });

  it('prefers API_PORT in development when both ports are present', () => {
    expect(
      resolveApiListenPort({
        NODE_ENV: 'development',
        PORT: 8080,
        API_PORT: 3001,
      }),
    ).toBe(3001);
  });

  it('falls back to PORT in development when API_PORT is absent', () => {
    expect(
      resolveApiListenPort({
        NODE_ENV: 'development',
        PORT: 8080,
      }),
    ).toBe(8080);
  });

  it('rejects a missing listen port instead of inventing a value', () => {
    expect(() =>
      resolveApiListenPort({
        NODE_ENV: 'production',
      }),
    ).toThrow(
      'API listen port is not configured. Set PORT in production or API_PORT for local development.',
    );
  });
});
