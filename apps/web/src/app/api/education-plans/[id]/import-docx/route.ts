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

const maximumDocxFileSize = 10 * 1024 * 1024;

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

function invalidDocument(message: string): Response {
  return jsonResponse(400, {
    code: 'EDUCATION_PLAN_DOCUMENT_INVALID',
    message,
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

  let incomingFormData: FormData;

  try {
    incomingFormData = await request.formData();
  } catch {
    return invalidDocument('Không đọc được file Word được gửi lên.');
  }

  const file = incomingFormData.get('file');

  if (!(file instanceof File)) {
    return invalidDocument('Chưa chọn file Word để nhập.');
  }

  if (
    file.size <= 0 ||
    file.size > maximumDocxFileSize ||
    !file.name.toLowerCase().endsWith('.docx')
  ) {
    return invalidDocument('Chỉ chấp nhận file .docx có dung lượng không quá 10 MB.');
  }

  const { id } = await context.params;

  const upstreamFormData = new FormData();

  upstreamFormData.append('file', file, file.name);

  let upstreamResponse: Response;

  try {
    upstreamResponse = await fetch(
      getUpstreamApiUrl(`education-plans/${encodeURIComponent(id)}/import-docx`),
      {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          Authorization: `Bearer ${sessionToken}`,
        },
        body: upstreamFormData,
        cache: 'no-store',
      },
    );
  } catch {
    return jsonResponse(503, {
      code: 'EDUCATION_PLAN_UPSTREAM_UNAVAILABLE',
      message: 'Education Plan service is temporarily unavailable.',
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
      code: `EDUCATION_PLAN_HTTP_${upstreamResponse.status}`,
      message: 'Không thể nhập file Word vào Kế hoạch giáo dục.',
    });
  }

  if (upstreamResponse.status !== 200) {
    return jsonResponse(502, {
      code: 'EDUCATION_PLAN_UPSTREAM_ERROR',
      message: 'Education Plan service returned an unexpected response.',
    });
  }

  if (!isRecord(payload)) {
    return jsonResponse(502, {
      code: 'EDUCATION_PLAN_INVALID_RESPONSE',
      message: 'Kết quả nhập file Word không hợp lệ.',
    });
  }

  return jsonResponse(200, payload);
}
