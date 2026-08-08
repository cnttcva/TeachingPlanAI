import { cookies } from 'next/headers';

export const SESSION_COOKIE_NAME = 'tpai_session';

export const authenticationNoStoreHeaders = {
  'Cache-Control': 'no-store',
} as const;

export function getUpstreamApiUrl(pathname: string): URL {
  const configuredBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL?.trim();

  if (!configuredBaseUrl) {
    throw new Error('NEXT_PUBLIC_API_BASE_URL is not configured.');
  }

  const normalizedBaseUrl = configuredBaseUrl.endsWith('/')
    ? configuredBaseUrl
    : `${configuredBaseUrl}/`;

  const normalizedPathname = pathname.replace(/^\/+/, '');

  return new URL(normalizedPathname, normalizedBaseUrl);
}

export async function setSessionCookie(sessionToken: string, expiresAt: string): Promise<void> {
  const expires = new Date(expiresAt);

  if (!Number.isFinite(expires.getTime()) || expires.getTime() <= Date.now()) {
    throw new Error('Session cookie expiration is invalid.');
  }

  const cookieStore = await cookies();

  cookieStore.set(SESSION_COOKIE_NAME, sessionToken, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    expires,
  });
}
