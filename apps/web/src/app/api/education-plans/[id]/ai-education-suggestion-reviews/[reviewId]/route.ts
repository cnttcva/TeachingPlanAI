import {
  authenticationNoStoreHeaders,
  getUpstreamApiUrl,
  readSessionToken,
} from '@/features/authentication/authentication-bff';

type UnknownRecord = Record<string, unknown>;

interface RouteContext {
  readonly params: Promise<{ readonly id: string; readonly reviewId: string }>;
}

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function jsonResponse(status: number, payload: unknown): Response {
  return Response.json(payload, { status, headers: authenticationNoStoreHeaders });
}

async function readJson(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

export async function PATCH(request: Request, context: RouteContext): Promise<Response> {
  const sessionToken = await readSessionToken();
  if (sessionToken === null) {
    return jsonResponse(401, { code: 'AUTHENTICATION_REQUIRED', message: 'Authentication is required.' });
  }

  const body = await request.text();
  if (body.trim().length === 0) {
    return jsonResponse(400, {
      code: 'EDUCATION_PLAN_AI_EDUCATION_INPUT_INVALID',
      message: 'Nội dung rà soát giáo dục AI chưa hợp lệ.',
    });
  }

  const { id, reviewId } = await context.params;
  let response: Response;
  try {
    response = await fetch(
      getUpstreamApiUrl(
        `education-plans/${encodeURIComponent(id)}/ai-education-suggestion-reviews/${encodeURIComponent(reviewId)}`,
      ),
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
  } catch {
    return jsonResponse(503, {
      code: 'EDUCATION_PLAN_AI_EDUCATION_UPSTREAM_UNAVAILABLE',
      message: 'Dịch vụ rà soát giáo dục AI tạm thời chưa sẵn sàng.',
    });
  }

  const payload = await readJson(response);
  if (!response.ok) {
    return jsonResponse(response.status, isRecord(payload) ? payload : {
      code: `EDUCATION_PLAN_AI_EDUCATION_HTTP_${response.status}`,
      message: 'Không thể cập nhật gợi ý giáo dục AI.',
    });
  }
  if (!isRecord(payload)) {
    return jsonResponse(502, {
      code: 'EDUCATION_PLAN_AI_EDUCATION_INVALID_RESPONSE',
      message: 'Dữ liệu rà soát giáo dục AI sau cập nhật không hợp lệ.',
    });
  }
  return jsonResponse(200, payload);
}
