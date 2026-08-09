import {
  authenticationNoStoreHeaders,
  getUpstreamApiUrl,
  readSessionToken,
} from '@/features/authentication/authentication-bff';
import { isCurrentContext } from '@/features/current-context/current-context-contract';

type UnknownRecord = Record<string, unknown>;

interface ErrorPayload {
  readonly code: string;
  readonly message: string;
}

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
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

function createCurrentContextError(status: number, code: string, message: string): Response {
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

function getFallbackAuthenticationError(status: 401 | 403): ErrorPayload {
  if (status === 401) {
    return {
      code: 'AUTHENTICATION_REQUIRED',
      message: 'Authentication is required.',
    };
  }

  return {
    code: 'AUTHENTICATION_FORBIDDEN',
    message: 'Không có quyền truy cập Current Context.',
  };
}

export async function GET(): Promise<Response> {
  let sessionToken: string | null;

  try {
    sessionToken = await readSessionToken();
  } catch {
    return createCurrentContextError(
      500,
      'CURRENT_CONTEXT_SESSION_COOKIE_ERROR',
      'Không thể đọc phiên đăng nhập.',
    );
  }

  if (sessionToken === null) {
    return createCurrentContextError(401, 'AUTHENTICATION_REQUIRED', 'Authentication is required.');
  }

  let upstreamResponse: Response;

  try {
    upstreamResponse = await fetch(getUpstreamApiUrl('current-context'), {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${sessionToken}`,
      },
      cache: 'no-store',
    });
  } catch {
    return createCurrentContextError(
      503,
      'CURRENT_CONTEXT_UPSTREAM_UNAVAILABLE',
      'Dịch vụ API hiện không khả dụng.',
    );
  }

  const payload = await readJson(upstreamResponse);

  if (upstreamResponse.status === 401 || upstreamResponse.status === 403) {
    const status = upstreamResponse.status;

    const errorPayload = isErrorPayload(payload) ? payload : getFallbackAuthenticationError(status);

    return createCurrentContextError(status, errorPayload.code, errorPayload.message);
  }

  if (upstreamResponse.status === 404) {
    const errorPayload = isErrorPayload(payload)
      ? payload
      : {
          code: 'CURRENT_CONTEXT_NOT_FOUND',
          message: 'Không tìm thấy Current Context đang hoạt động.',
        };

    return createCurrentContextError(404, errorPayload.code, errorPayload.message);
  }

  if (!upstreamResponse.ok) {
    return createCurrentContextError(
      502,
      'CURRENT_CONTEXT_UPSTREAM_ERROR',
      'Không thể tải Current Context từ dịch vụ API.',
    );
  }

  if (!isCurrentContext(payload)) {
    return createCurrentContextError(
      502,
      'CURRENT_CONTEXT_INVALID_RESPONSE',
      'Dịch vụ API trả về Current Context không hợp lệ.',
    );
  }

  return Response.json(payload, {
    status: 200,
    headers: authenticationNoStoreHeaders,
  });
}
