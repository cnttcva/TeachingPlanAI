import {
  authenticationNoStoreHeaders,
  getUpstreamApiUrl,
  setSessionCookie,
} from '@/features/authentication/authentication-bff';

type UnknownRecord = Record<string, unknown>;

interface LoginResult {
  readonly sessionToken: string;
  readonly expiresAt: string;
}

interface ErrorPayload {
  readonly code: string;
  readonly message: string;
}

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isLoginResult(value: unknown): value is LoginResult {
  if (!isRecord(value)) {
    return false;
  }

  const sessionToken = value['sessionToken'];

  const expiresAt = value['expiresAt'];

  return (
    typeof sessionToken === 'string' &&
    /^[A-Za-z0-9_-]{43}$/.test(sessionToken) &&
    typeof expiresAt === 'string' &&
    Number.isFinite(Date.parse(expiresAt)) &&
    Date.parse(expiresAt) > Date.now()
  );
}

function isErrorPayload(value: unknown): value is ErrorPayload {
  return (
    isRecord(value) && typeof value['code'] === 'string' && typeof value['message'] === 'string'
  );
}

async function readJson(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

function createAuthenticationError(status: number, code: string, message: string): Response {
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

function getFallbackError(status: number): ErrorPayload {
  if (status === 400) {
    return {
      code: 'AUTHENTICATION_LOGIN_REQUEST_INVALID',
      message: 'Yêu cầu đăng nhập không hợp lệ.',
    };
  }

  if (status === 401) {
    return {
      code: 'AUTHENTICATION_INVALID_CREDENTIALS',
      message: 'Thông tin đăng nhập không hợp lệ.',
    };
  }

  return {
    code: 'AUTHENTICATION_FORBIDDEN',
    message: 'Tài khoản không được phép truy cập đơn vị đã chọn.',
  };
}

async function revokeUnboundUpstreamSession(sessionToken: string): Promise<void> {
  try {
    await fetch(getUpstreamApiUrl('authentication/logout'), {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${sessionToken}`,
      },
      cache: 'no-store',
    });
  } catch {
    /*
     * Best-effort cleanup only.
     *
     * The browser never receives the raw token, and the server-side
     * session still has its absolute expiration if upstream revocation
     * is temporarily unavailable.
     */
  }
}

export async function POST(request: Request): Promise<Response> {
  let requestBody: string;

  try {
    requestBody = await request.text();
  } catch {
    return createAuthenticationError(
      400,
      'AUTHENTICATION_LOGIN_REQUEST_INVALID',
      'Yêu cầu đăng nhập không hợp lệ.',
    );
  }

  let upstreamResponse: Response;

  try {
    upstreamResponse = await fetch(getUpstreamApiUrl('authentication/login'), {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: requestBody,
      cache: 'no-store',
    });
  } catch {
    return createAuthenticationError(
      503,
      'AUTHENTICATION_UPSTREAM_UNAVAILABLE',
      'Dịch vụ xác thực hiện không khả dụng.',
    );
  }

  const payload = await readJson(upstreamResponse);

  if (
    upstreamResponse.status === 400 ||
    upstreamResponse.status === 401 ||
    upstreamResponse.status === 403
  ) {
    const errorPayload = isErrorPayload(payload)
      ? payload
      : getFallbackError(upstreamResponse.status);

    return createAuthenticationError(
      upstreamResponse.status,
      errorPayload.code,
      errorPayload.message,
    );
  }

  if (!upstreamResponse.ok) {
    return createAuthenticationError(
      502,
      'AUTHENTICATION_UPSTREAM_ERROR',
      'Dịch vụ xác thực trả về lỗi.',
    );
  }

  if (!isLoginResult(payload)) {
    return createAuthenticationError(
      502,
      'AUTHENTICATION_INVALID_RESPONSE',
      'Dịch vụ xác thực trả về dữ liệu không hợp lệ.',
    );
  }

  try {
    await setSessionCookie(payload.sessionToken, payload.expiresAt);
  } catch {
    await revokeUnboundUpstreamSession(payload.sessionToken);

    return createAuthenticationError(
      500,
      'AUTHENTICATION_SESSION_COOKIE_ERROR',
      'Không thể thiết lập phiên đăng nhập.',
    );
  }

  /*
   * The raw opaque session token is deliberately never returned
   * to browser JavaScript. It exists only in the HttpOnly cookie.
   */
  return new Response(null, {
    status: 204,
    headers: authenticationNoStoreHeaders,
  });
}
