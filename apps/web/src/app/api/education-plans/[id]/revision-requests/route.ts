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
    isRecord(value) &&
    typeof value['code'] === 'string' &&
    typeof value['message'] === 'string'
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
    code: 'EDUCATION_PLAN_REVISION_UPSTREAM_UNAVAILABLE',
    message: 'Education Plan revision service is temporarily unavailable.',
  });
}

function upstreamError(): Response {
  return jsonResponse(502, {
    code: 'EDUCATION_PLAN_REVISION_UPSTREAM_ERROR',
    message: 'Education Plan revision service returned an unexpected response.',
  });
}

async function mapErrorOrUnexpected(upstreamResponse: Response): Promise<Response | null> {
  const payload = await readJson(upstreamResponse);

  if (
    upstreamResponse.status === 400 ||
    upstreamResponse.status === 401 ||
    upstreamResponse.status === 403 ||
    upstreamResponse.status === 404 ||
    upstreamResponse.status === 409
  ) {
    if (isErrorPayload(payload)) {
      return jsonResponse(upstreamResponse.status, payload);
    }

    return jsonResponse(upstreamResponse.status, {
      code: `EDUCATION_PLAN_REVISION_HTTP_${upstreamResponse.status}`,
      message: 'Education Plan revision request could not be completed.',
    });
  }

  if (
    upstreamResponse.status !== 200 &&
    upstreamResponse.status !== 201
  ) {
    return upstreamError();
  }

  if (upstreamResponse.status === 200 && !Array.isArray(payload)) {
    return jsonResponse(502, {
      code: 'EDUCATION_PLAN_REVISION_INVALID_RESPONSE',
      message: 'Education Plan revision history response is invalid.',
    });
  }

  if (upstreamResponse.status === 201 && !isRecord(payload)) {
    return jsonResponse(502, {
      code: 'EDUCATION_PLAN_REVISION_INVALID_RESPONSE',
      message: 'Education Plan revision request response is invalid.',
    });
  }

  return jsonResponse(upstreamResponse.status, payload);
}

export async function GET(_request: Request, context: RouteContext): Promise<Response> {
  const sessionToken = await readSessionToken();

  if (sessionToken === null) {
    return authenticationRequired();
  }

  const { id } = await context.params;

  try {
    const upstreamResponse = await fetch(
      getUpstreamApiUrl(
        `education-plans/${encodeURIComponent(id)}/revision-requests`,
      ),
      {
        method: 'GET',
        headers: {
          Accept: 'application/json',
          Authorization: `Bearer ${sessionToken}`,
        },
        cache: 'no-store',
      },
    );

    const response = await mapErrorOrUnexpected(upstreamResponse);

    return response ?? upstreamError();
  } catch {
    return upstreamUnavailable();
  }
}

export async function POST(request: Request, context: RouteContext): Promise<Response> {
  const sessionToken = await readSessionToken();

  if (sessionToken === null) {
    return authenticationRequired();
  }

  const body = await request.text();

  if (body.trim().length === 0) {
    return jsonResponse(400, {
      code: 'EDUCATION_PLAN_REVISION_REQUEST_INVALID',
      message: 'Education Plan revision request body is required.',
    });
  }

  const { id } = await context.params;

  try {
    const upstreamResponse = await fetch(
      getUpstreamApiUrl(
        `education-plans/${encodeURIComponent(id)}/revision-requests`,
      ),
      {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          Authorization: `Bearer ${sessionToken}`,
          'Content-Type': 'application/json',
        },
        body,
        cache: 'no-store',
      },
    );

    const response = await mapErrorOrUnexpected(upstreamResponse);

    return response ?? upstreamError();
  } catch {
    return upstreamUnavailable();
  }
}
