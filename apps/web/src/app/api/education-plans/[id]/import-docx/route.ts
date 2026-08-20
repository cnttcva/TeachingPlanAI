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

function decodeSourceFileName(value: FormDataEntryValue | null): string | null {
  if (typeof value !== 'string' || value.length === 0 || value.length > 2_048) {
    return null;
  }

  try {
    const decoded = decodeURIComponent(value).normalize('NFC');

    if (
      decoded.length === 0 ||
      decoded.length > 255 ||
      /[\u0000-\u001f\u007f]/.test(decoded) ||
      decoded.includes('/') ||
      decoded.includes('\\') ||
      !decoded.toLowerCase().endsWith('.docx')
    ) {
      return null;
    }

    return decoded;
  } catch {
    return null;
  }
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
  const sourceFileNameEncoded = incomingFormData.get('sourceFileNameEncoded');
  const action = incomingFormData.get('action');
  const previewFingerprint = incomingFormData.get('previewFingerprint');

  if (!(file instanceof File)) {
    return invalidDocument('Chưa chọn file Word để nhập.');
  }

  const sourceFileName = decodeSourceFileName(sourceFileNameEncoded);

  if (sourceFileName === null) {
    return invalidDocument(
      'T\u00ean file Word kh\u00f4ng h\u1ee3p l\u1ec7. Vui l\u00f2ng ch\u1ecdn l\u1ea1i file .docx.',
    );
  }

  if (
    file.size <= 0 ||
    file.size > maximumDocxFileSize ||
    !file.name.toLowerCase().endsWith('.docx')
  ) {
    return invalidDocument('Chỉ chấp nhận file .docx có dung lượng không quá 10 MB.');
  }

  if (action !== 'preview' && action !== 'confirm') {
    return invalidDocument('Thao tác nhập Word chưa hợp lệ.');
  }

  if (
    action === 'confirm' &&
    (typeof previewFingerprint !== 'string' || !/^[0-9a-f]{64}$/.test(previewFingerprint))
  ) {
    return invalidDocument('Thông tin xác nhận xem trước chưa hợp lệ.');
  }

  const { id } = await context.params;

  const upstreamFormData = new FormData();

  upstreamFormData.append('file', file, 'upload.docx');
  upstreamFormData.append('sourceFileNameEncoded', sourceFileNameEncoded as string);
  upstreamFormData.append('action', action);

  if (action === 'confirm' && typeof previewFingerprint === 'string') {
    upstreamFormData.append('previewFingerprint', previewFingerprint);
  }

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
    upstreamResponse.status === 404 ||
    upstreamResponse.status === 409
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
