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

export async function GET(_request: Request, context: RouteContext): Promise<Response> {
  const sessionToken = await readSessionToken();

  if (sessionToken === null) {
    return jsonResponse(401, {
      code: 'AUTHENTICATION_REQUIRED',

      message: 'Authentication is required.',
    });
  }

  const { id } = await context.params;

  let upstreamResponse: Response;

  try {
    upstreamResponse = await fetch(
      getUpstreamApiUrl(`education-plans/${encodeURIComponent(id)}/digital-competency-candidates`),
      {
        method: 'GET',

        headers: {
          Accept: 'application/json',

          Authorization: `Bearer ${sessionToken}`,
        },

        cache: 'no-store',
      },
    );
  } catch {
    return jsonResponse(503, {
      code: 'EDUCATION_PLAN_DIGITAL_COMPETENCY_UPSTREAM_UNAVAILABLE',

      message: 'Digital Competency suggestion service is temporarily unavailable.',
    });
  }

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
      code: `EDUCATION_PLAN_DIGITAL_COMPETENCY_HTTP_${upstreamResponse.status}`,

      message: 'Không thể lấy gợi ý năng lực số.',
    });
  }

  if (upstreamResponse.status !== 200) {
    return jsonResponse(502, {
      code: 'EDUCATION_PLAN_DIGITAL_COMPETENCY_UPSTREAM_ERROR',

      message: 'Digital Competency suggestion service returned an unexpected response.',
    });
  }

  if (!isRecord(payload)) {
    return jsonResponse(502, {
      code: 'EDUCATION_PLAN_DIGITAL_COMPETENCY_INVALID_RESPONSE',

      message: 'Dữ liệu gợi ý năng lực số nhận được không hợp lệ.',
    });
  }

  return jsonResponse(200, payload);
}
