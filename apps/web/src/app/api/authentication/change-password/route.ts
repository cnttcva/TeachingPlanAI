import {
  authenticationNoStoreHeaders,
  clearSessionCookie,
  getUpstreamApiUrl,
  readSessionToken,
} from '@/features/authentication/authentication-bff';

function jsonResponse(status: number, payload: unknown): Response {
  return Response.json(payload, {
    status,
    headers: authenticationNoStoreHeaders,
  });
}

export async function POST(request: Request): Promise<Response> {
  let sessionToken: string | null;

  try {
    sessionToken = await readSessionToken();
  } catch {
    return jsonResponse(500, {
      code: 'AUTHENTICATION_SESSION_COOKIE_ERROR',
      message: 'Không thể đọc phiên đăng nhập.',
    });
  }

  if (sessionToken === null) {
    return jsonResponse(401, {
      code: 'AUTHENTICATION_REQUIRED',
      message: 'Authentication is required.',
    });
  }

  let upstreamResponse: Response;

  try {
    upstreamResponse = await fetch(getUpstreamApiUrl('authentication/change-password'), {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${sessionToken}`,
        'Content-Type': 'application/json',
      },
      body: await request.text(),
      cache: 'no-store',
    });
  } catch {
    return jsonResponse(503, {
      code: 'AUTHENTICATION_UPSTREAM_UNAVAILABLE',
      message: 'Dịch vụ xác thực hiện không khả dụng.',
    });
  }

  if (upstreamResponse.status === 204) {
    try {
      await clearSessionCookie();
    } catch {
      return jsonResponse(500, {
        code: 'AUTHENTICATION_SESSION_COOKIE_ERROR',
        message: 'Mật khẩu đã đổi nhưng không thể xóa phiên đăng nhập trên trình duyệt.',
      });
    }

    return new Response(null, {
      status: 204,
      headers: authenticationNoStoreHeaders,
    });
  }

  const payload = await upstreamResponse.text();

  return new Response(payload, {
    status: upstreamResponse.status,
    headers: {
      ...authenticationNoStoreHeaders,
      'Content-Type':
        upstreamResponse.headers.get('content-type') ?? 'application/json; charset=utf-8',
    },
  });
}
