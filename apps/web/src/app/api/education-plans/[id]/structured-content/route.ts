import {
  authenticationNoStoreHeaders,
  getUpstreamApiUrl,
  readSessionToken,
} from '@/features/authentication/authentication-bff';

type UnknownRecord = Record<string, unknown>;

interface RouteContext {
  readonly params: Promise<{
    readonly id: string;
  }>;
}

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

function jsonResponse(status: number, payload: unknown): Response {
  return Response.json(payload, {
    status,
    headers: authenticationNoStoreHeaders,
  });
}

function authenticationRequired(): Response {
  return jsonResponse(401, {
    code: 'AUTHENTICATION_REQUIRED',
    message: 'Authentication is required.',
  });
}

function upstreamUnavailable(): Response {
  return jsonResponse(503, {
    code: 'EDUCATION_PLAN_UPSTREAM_UNAVAILABLE',
    message: 'Education Plan service is temporarily unavailable.',
  });
}

function upstreamError(): Response {
  return jsonResponse(502, {
    code: 'EDUCATION_PLAN_UPSTREAM_ERROR',
    message: 'Education Plan service returned an unexpected response.',
  });
}

async function mapUpstreamResponse(upstreamResponse: Response): Promise<Response> {
  const payload = await readJson(upstreamResponse);

  if (
    upstreamResponse.status === 400 ||
    upstreamResponse.status === 401 ||
    upstreamResponse.status === 403 ||
    upstreamResponse.status === 404
  ) {
    if (isErrorPayload(payload)) {
      return jsonResponse(upstreamResponse.status, payload);
    }

    return jsonResponse(upstreamResponse.status, {
      code: `EDUCATION_PLAN_HTTP_${upstreamResponse.status}`,
      message: 'Không thể xử lý dữ liệu cấu trúc Phụ lục III.',
    });
  }

  if (upstreamResponse.status !== 200) {
    return upstreamError();
  }

  if (!isRecord(payload)) {
    return jsonResponse(502, {
      code: 'EDUCATION_PLAN_INVALID_RESPONSE',
      message: 'Dữ liệu cấu trúc Phụ lục III nhận được không hợp lệ.',
    });
  }

  return jsonResponse(200, payload);
}

async function getPlanId(context: RouteContext): Promise<string> {
  const params = await context.params;

  return params.id;
}

export async function GET(_request: Request, context: RouteContext): Promise<Response> {
  const sessionToken = await readSessionToken();

  if (sessionToken === null) {
    return authenticationRequired();
  }

  const id = await getPlanId(context);

  try {
    const upstreamResponse = await fetch(
      getUpstreamApiUrl(`education-plans/${encodeURIComponent(id)}/structured-content`),
      {
        method: 'GET',
        headers: {
          Accept: 'application/json',
          Authorization: `Bearer ${sessionToken}`,
        },
        cache: 'no-store',
      },
    );

    return await mapUpstreamResponse(upstreamResponse);
  } catch {
    return upstreamUnavailable();
  }
}

export async function PATCH(request: Request, context: RouteContext): Promise<Response> {
  const sessionToken = await readSessionToken();

  if (sessionToken === null) {
    return authenticationRequired();
  }

  const body = await request.text();

  if (body.trim().length === 0) {
    return jsonResponse(400, {
      code: 'EDUCATION_PLAN_REQUEST_INVALID',
      message: 'Dữ liệu cấu trúc Phụ lục III chưa hợp lệ.',
    });
  }

  const id = await getPlanId(context);

  try {
    const upstreamResponse = await fetch(
      getUpstreamApiUrl(`education-plans/${encodeURIComponent(id)}/structured-content`),
      {
        method: 'PATCH',
        headers: {
          Accept: 'application/json',
          Authorization: `Bearer ${sessionToken}`,
          'Content-Type': 'application/json',
        },
        body,
        cache: 'no-store',
      },
    );

    return await mapUpstreamResponse(upstreamResponse);
  } catch {
    return upstreamUnavailable();
  }
}
