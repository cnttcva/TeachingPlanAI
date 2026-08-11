import { getUpstreamApiUrl, readSessionToken } from '@/features/authentication/authentication-bff';

interface RouteContext {
  readonly params: Promise<{
    readonly id: string;
  }>;
}

function jsonResponse(status: number, payload: unknown): Response {
  return Response.json(payload, {
    status,
    headers: {
      'Cache-Control': 'no-store',
    },
  });
}

export async function PATCH(request: Request, context: RouteContext): Promise<Response> {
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
      code: 'EDUCATION_PLAN_REQUEST_INVALID',
      message: 'Thông tin hành chính chưa hợp lệ.',
    });
  }

  const { id } = await context.params;

  let upstreamResponse: Response;

  try {
    upstreamResponse = await fetch(
      getUpstreamApiUrl(`education-plans/${encodeURIComponent(id)}/administrative-metadata`),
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
      code: 'EDUCATION_PLAN_UPSTREAM_UNAVAILABLE',
      message: 'Education Plan service is temporarily unavailable.',
    });
  }

  const responseBody = await upstreamResponse.text();

  return new Response(responseBody, {
    status: upstreamResponse.status,
    headers: {
      'Cache-Control': 'no-store',
      'Content-Type':
        upstreamResponse.headers.get('content-type') ?? 'application/json; charset=utf-8',
    },
  });
}
