import {
  authenticationNoStoreHeaders,
  getUpstreamApiUrl,
  readSessionToken,
} from '@/features/authentication/authentication-bff';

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

async function forwardAuthenticated(
  sessionToken: string,
  method: 'GET' | 'POST',
  body?: string,
): Promise<Response> {
  const headers: Record<string, string> = {
    Accept: 'application/json',
    Authorization: `Bearer ${sessionToken}`,
  };

  if (method === 'POST') {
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

  return await fetch(getUpstreamApiUrl('education-plans'), init);
}

export async function GET(): Promise<Response> {
  const sessionToken = await readSessionToken();

  if (sessionToken === null) {
    return authenticationRequired();
  }

  let upstreamResponse: Response;

  try {
    upstreamResponse = await forwardAuthenticated(sessionToken, 'GET');
  } catch {
    return upstreamUnavailable();
  }

  const payload = await readJson(upstreamResponse);

  if (upstreamResponse.status === 401 || upstreamResponse.status === 403) {
    if (isErrorPayload(payload)) {
      return jsonResponse(upstreamResponse.status, payload);
    }

    return jsonResponse(upstreamResponse.status, {
      code:
        upstreamResponse.status === 401 ? 'AUTHENTICATION_REQUIRED' : 'AUTHENTICATION_FORBIDDEN',
      message:
        upstreamResponse.status === 401 ? 'Authentication is required.' : 'Access is forbidden.',
    });
  }

  if (!upstreamResponse.ok) {
    return upstreamError();
  }

  if (!Array.isArray(payload)) {
    return jsonResponse(502, {
      code: 'EDUCATION_PLAN_INVALID_RESPONSE',
      message: 'Education Plan list response is invalid.',
    });
  }

  return jsonResponse(200, payload);
}

export async function POST(request: Request): Promise<Response> {
  const sessionToken = await readSessionToken();

  if (sessionToken === null) {
    return authenticationRequired();
  }

  const requestBody = await request.text();

  if (requestBody.trim().length === 0) {
    return jsonResponse(400, {
      code: 'EDUCATION_PLAN_REQUEST_INVALID',
      message: 'Thông tin Kế hoạch giáo dục chưa hợp lệ.',
    });
  }

  let upstreamResponse: Response;

  try {
    upstreamResponse = await forwardAuthenticated(sessionToken, 'POST', requestBody);
  } catch {
    return upstreamUnavailable();
  }

  const payload = await readJson(upstreamResponse);

  if (
    upstreamResponse.status === 400 ||
    upstreamResponse.status === 401 ||
    upstreamResponse.status === 403
  ) {
    if (isErrorPayload(payload)) {
      return jsonResponse(upstreamResponse.status, payload);
    }

    return jsonResponse(upstreamResponse.status, {
      code: `EDUCATION_PLAN_HTTP_${upstreamResponse.status}`,
      message: 'Education Plan request could not be completed.',
    });
  }

  if (upstreamResponse.status !== 201) {
    return upstreamError();
  }

  if (!isRecord(payload)) {
    return jsonResponse(502, {
      code: 'EDUCATION_PLAN_INVALID_RESPONSE',
      message: 'Created Education Plan response is invalid.',
    });
  }

  return jsonResponse(201, payload);
}
