import {
  authenticationNoStoreHeaders,
  clearSessionCookie,
  getUpstreamApiUrl,
  readSessionToken,
} from '@/features/authentication/authentication-bff';

function createLogoutError(status: number, code: string, message: string): Response {
  return Response.json(
    {
      code,
      message,
    },
    {
      status,
      headers: authenticationNoStoreHeaders,
    },
  );
}

async function createSuccessfulLogoutResponse(): Promise<Response> {
  try {
    await clearSessionCookie();
  } catch {
    return createLogoutError(
      500,
      'AUTHENTICATION_SESSION_COOKIE_ERROR',
      'Không thể xóa phiên đăng nhập trên trình duyệt.',
    );
  }

  return new Response(null, {
    status: 204,
    headers: authenticationNoStoreHeaders,
  });
}

export async function POST(): Promise<Response> {
  let sessionToken: string | null;

  try {
    sessionToken = await readSessionToken();
  } catch {
    return createLogoutError(
      500,
      'AUTHENTICATION_SESSION_COOKIE_ERROR',
      'Không thể đọc phiên đăng nhập.',
    );
  }

  /*
   * Logout is idempotent. If the browser has no session cookie,
   * defensively expire the cookie and return success without
   * contacting the API.
   */
  if (sessionToken === null) {
    return createSuccessfulLogoutResponse();
  }

  let upstreamResponse: Response;

  try {
    upstreamResponse = await fetch(getUpstreamApiUrl('authentication/logout'), {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${sessionToken}`,
      },
      cache: 'no-store',
    });
  } catch {
    /*
     * Keep the browser cookie when revocation could not be attempted.
     * This preserves the ability to retry server-side revocation.
     */
    return createLogoutError(
      503,
      'AUTHENTICATION_UPSTREAM_UNAVAILABLE',
      'Dịch vụ xác thực hiện không khả dụng.',
    );
  }

  /*
   * 204 means the API completed idempotent revocation.
   * 401 means the presented browser session is already unusable.
   * In both cases it is safe to remove the local cookie.
   */
  if (upstreamResponse.status === 204 || upstreamResponse.status === 401) {
    return createSuccessfulLogoutResponse();
  }

  /*
   * Do not clear the cookie after an unexpected upstream failure.
   * The PostgreSQL session may still be ACTIVE and logout should be
   * retryable instead of silently abandoning that server-side session.
   */
  return createLogoutError(
    502,
    'AUTHENTICATION_LOGOUT_UPSTREAM_ERROR',
    'Không thể hoàn tất đăng xuất với dịch vụ xác thực.',
  );
}
