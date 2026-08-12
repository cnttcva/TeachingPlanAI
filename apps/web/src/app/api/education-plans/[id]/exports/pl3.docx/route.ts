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

const docxContentType = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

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

function createDocxResponse(contentDisposition: string, bytes: ArrayBuffer): Response {
  const headers = new Headers(authenticationNoStoreHeaders);

  headers.set('Content-Type', docxContentType);
  headers.set('Content-Disposition', contentDisposition);
  headers.set('X-Content-Type-Options', 'nosniff');

  return new Response(bytes, {
    status: 200,
    headers,
  });
}

export async function GET(_request: Request, context: RouteContext): Promise<Response> {
  let sessionToken: string | null;

  try {
    sessionToken = await readSessionToken();
  } catch {
    return jsonResponse(500, {
      code: 'EDUCATION_PLAN_EXPORT_SESSION_COOKIE_ERROR',
      message: 'Không thể đọc phiên đăng nhập.',
    });
  }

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
      getUpstreamApiUrl(`education-plans/${encodeURIComponent(id)}/exports/pl3.docx`),
      {
        method: 'GET',
        headers: {
          Accept: docxContentType,
          Authorization: `Bearer ${sessionToken}`,
        },
        cache: 'no-store',
      },
    );
  } catch {
    return jsonResponse(503, {
      code: 'EDUCATION_PLAN_EXPORT_UPSTREAM_UNAVAILABLE',
      message: 'Dịch vụ xuất Kế hoạch giáo dục hiện không khả dụng.',
    });
  }

  if (
    upstreamResponse.status === 400 ||
    upstreamResponse.status === 401 ||
    upstreamResponse.status === 403 ||
    upstreamResponse.status === 404 ||
    upstreamResponse.status === 409
  ) {
    const payload = await readJson(upstreamResponse);

    if (isErrorPayload(payload)) {
      return jsonResponse(upstreamResponse.status, payload);
    }

    return jsonResponse(upstreamResponse.status, {
      code: `EDUCATION_PLAN_EXPORT_HTTP_${upstreamResponse.status}`,
      message: 'Không thể xuất Kế hoạch giáo dục.',
    });
  }

  if (upstreamResponse.status !== 200) {
    return jsonResponse(502, {
      code: 'EDUCATION_PLAN_EXPORT_UPSTREAM_ERROR',
      message: 'Dịch vụ xuất Kế hoạch giáo dục trả về phản hồi không hợp lệ.',
    });
  }

  const contentType = upstreamResponse.headers.get('content-type');

  if (contentType === null || !contentType.toLowerCase().includes(docxContentType)) {
    return jsonResponse(502, {
      code: 'EDUCATION_PLAN_EXPORT_INVALID_CONTENT_TYPE',
      message: 'Dịch vụ xuất Kế hoạch giáo dục không trả về tệp Word hợp lệ.',
    });
  }

  const contentDisposition = upstreamResponse.headers.get('content-disposition');

  if (
    contentDisposition === null ||
    !contentDisposition.toLowerCase().startsWith('attachment;') ||
    !contentDisposition.toLowerCase().includes('filename=')
  ) {
    return jsonResponse(502, {
      code: 'EDUCATION_PLAN_EXPORT_INVALID_CONTENT_DISPOSITION',
      message: 'Dịch vụ xuất Kế hoạch giáo dục không trả về tên tệp hợp lệ.',
    });
  }

  const bytes = await upstreamResponse.arrayBuffer();
  const signature = new Uint8Array(bytes, 0, Math.min(bytes.byteLength, 2));

  if (
    bytes.byteLength < 4 ||
    signature.length < 2 ||
    signature[0] !== 0x50 ||
    signature[1] !== 0x4b
  ) {
    return jsonResponse(502, {
      code: 'EDUCATION_PLAN_EXPORT_INVALID_DOCX',
      message: 'Tệp Word nhận được từ dịch vụ xuất không hợp lệ.',
    });
  }

  return createDocxResponse(contentDisposition, bytes);
}
