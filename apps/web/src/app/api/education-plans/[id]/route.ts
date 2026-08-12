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

async function getPlanId(context: RouteContext): Promise<string> {
  const params = await context.params;

  return params.id;
}

async function forwardAuthenticated(
  sessionToken: string,
  path: string,
  method: 'GET' | 'PATCH',
  body?: string,
): Promise<Response> {
  const headers: Record<string, string> = {
    Accept: 'application/json',
    Authorization: `Bearer ${sessionToken}`,
  };

  if (method === 'PATCH') {
    headers['Content-Type'] = 'application/json';
  }

  const init: RequestInit = {
    method,
    headers,
    cache: 'no-store',
  };

  if (body !== undefined) {
    init.body = body;
  }

  return await fetch(getUpstreamApiUrl(path), init);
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
      message: 'Education Plan request could not be completed.',
    });
  }

  if (upstreamResponse.status !== 200) {
    return upstreamError();
  }

  if (!isRecord(payload)) {
    return jsonResponse(502, {
      code: 'EDUCATION_PLAN_INVALID_RESPONSE',
      message: 'Education Plan detail response is invalid.',
    });
  }

  return jsonResponse(200, payload);
}

export async function GET(request: Request, context: RouteContext): Promise<Response> {
  void request;

  const sessionToken = await readSessionToken();

  if (sessionToken === null) {
    return authenticationRequired();
  }

  const id = await getPlanId(context);

  try {
    const upstreamResponse = await forwardAuthenticated(
      sessionToken,
      `education-plans/${encodeURIComponent(id)}`,
      'GET',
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
      message: 'Thông tin Kế hoạch giáo dục chưa hợp lệ.',
    });
  }

  const id = await getPlanId(context);

  try {
    const upstreamResponse = await forwardAuthenticated(
      sessionToken,
      `education-plans/${encodeURIComponent(id)}/content`,
      'PATCH',
      body,
    );

    return await mapUpstreamResponse(upstreamResponse);
  } catch {
    return upstreamUnavailable();
  }
}
export async function DELETE(request: Request, context: RouteContext): Promise<Response> {
  void request;

  const sessionToken = await readSessionToken();

  if (sessionToken === null) {
    return authenticationRequired();
  }

  const id = await getPlanId(context);
  let upstreamResponse: Response;

  try {
    upstreamResponse = await fetch(getUpstreamApiUrl(`education-plans/${encodeURIComponent(id)}`), {
      method: 'DELETE',
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${sessionToken}`,
      },
      cache: 'no-store',
    });
  } catch {
    return upstreamUnavailable();
  }

  if (upstreamResponse.status === 204) {
    return new Response(null, {
      status: 204,
      headers: authenticationNoStoreHeaders,
    });
  }

  const payload = await readJson(upstreamResponse);

  if (
    upstreamResponse.status === 401 ||
    upstreamResponse.status === 403 ||
    upstreamResponse.status === 404
  ) {
    if (isErrorPayload(payload)) {
      return jsonResponse(upstreamResponse.status, payload);
    }

    return jsonResponse(upstreamResponse.status, {
      code: `EDUCATION_PLAN_HTTP_${upstreamResponse.status}`,
      message: 'Education Plan request could not be completed.',
    });
  }

  return upstreamError();
}
