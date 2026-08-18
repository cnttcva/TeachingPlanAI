import {
  authenticationNoStoreHeaders,
  getUpstreamApiUrl,
  readSessionToken,
} from '@/features/authentication/authentication-bff';

interface RouteContext {
  readonly params: Promise<{
    readonly action: string;
  }>;
}

type UnknownRecord = Record<string, unknown>;

const maximumExcelFileSize = 5 * 1024 * 1024;

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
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

function invalidFile(message: string): Response {
  return jsonResponse(400, {
    code: 'SCHOOL_ADMINISTRATION_MEMBER_IMPORT_INVALID',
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

  const { action } = await context.params;

  if (action !== 'preview' && action !== 'confirm') {
    return jsonResponse(404, {
      code: 'SCHOOL_ADMINISTRATION_MEMBER_IMPORT_ROUTE_NOT_FOUND',
      message: 'Không tìm thấy thao tác import thành viên.',
    });
  }

  let incomingFormData: FormData;

  try {
    incomingFormData = await request.formData();
  } catch {
    return invalidFile('Không đọc được file Excel được gửi lên.');
  }

  const file = incomingFormData.get('file');

  if (!(file instanceof File)) {
    return invalidFile('Chưa chọn file Excel để import.');
  }

  if (
    file.size <= 0 ||
    file.size > maximumExcelFileSize ||
    !file.name.toLowerCase().endsWith('.xlsx')
  ) {
    return invalidFile('Chỉ chấp nhận file .xlsx có dung lượng không quá 5 MB.');
  }

  const upstreamFormData = new FormData();
  upstreamFormData.append('file', file, file.name);

  let upstreamResponse: Response;

  try {
    upstreamResponse = await fetch(
      getUpstreamApiUrl(`administration/member-import/${action}`),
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
      code: 'SCHOOL_ADMINISTRATION_UPSTREAM_UNAVAILABLE',
      message: 'Dịch vụ quản trị nhà trường hiện không khả dụng.',
    });
  }

  const payload = await readJson(upstreamResponse);

  if (!isRecord(payload)) {
    return jsonResponse(502, {
      code: 'SCHOOL_ADMINISTRATION_MEMBER_IMPORT_INVALID_RESPONSE',
      message: 'Dịch vụ import thành viên trả về dữ liệu không hợp lệ.',
    });
  }

  return jsonResponse(upstreamResponse.status, payload);
}
