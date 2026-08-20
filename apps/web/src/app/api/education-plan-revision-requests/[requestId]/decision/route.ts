import {
  authenticationNoStoreHeaders,
  getUpstreamApiUrl,
  readSessionToken,
} from '@/features/authentication/authentication-bff';

type UnknownRecord = Record<string, unknown>;

interface RouteContext {
  readonly params: Promise<{
    readonly requestId: string;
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

export async function POST(request: Request, context: RouteContext): Promise<Response> {
  const sessionToken = await readSessionToken();

  if (sessionToken === null) {
    return jsonResponse(401, {
      code: 'AUTHENTICATION_REQUIRED',
      message: 'Authentication is required.',
    });
  }

  const body = await request.text();

  if (body.trim().length === 0) {
    return jsonResponse(400, {
      code: 'EDUCATION_PLAN_REVISION_REQUEST_INVALID',
      message: 'Education Plan revision decision body is required.',
    });
  }

  const { requestId } = await context.params;
  let upstreamResponse: Response;

  try {
    upstreamResponse = await fetch(
      getUpstreamApiUrl(
        `education-plan-revision-requests/${encodeURIComponent(requestId)}/decision`,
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
  } catch {
    return jsonResponse(503, {
      code: 'EDUCATION_PLAN_REVISION_UPSTREAM_UNAVAILABLE',
      message: 'Education Plan revision service is temporarily unavailable.',
    });
  }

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
      message: 'Education Plan revision decision could not be completed.',
    });
  }

  if (upstreamResponse.status !== 200) {
    return jsonResponse(502, {
      code: 'EDUCATION_PLAN_REVISION_UPSTREAM_ERROR',
      message: 'Education Plan revision service returned an unexpected response.',
    });
  }

  if (!isRecord(payload)) {
    return jsonResponse(502, {
      code: 'EDUCATION_PLAN_REVISION_INVALID_RESPONSE',
      message: 'Education Plan revision decision response is invalid.',
    });
  }

  return jsonResponse(200, payload);
}
