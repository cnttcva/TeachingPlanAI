import {
  authenticationNoStoreHeaders,
  getUpstreamApiUrl,
  readSessionToken,
} from '@/features/authentication/authentication-bff';

interface RouteContext {
  readonly params: Promise<{
    readonly path?: readonly string[];
  }>;
}

type SupportedMethod = 'GET' | 'POST' | 'PUT' | 'PATCH';
type UnknownRecord = Record<string, unknown>;

interface ErrorPayload {
  readonly code: string;
  readonly message: string;
}

const docxContentType =
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

async function readJson(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    return null;
  }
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

function unsupportedRoute(): Response {
  return jsonResponse(404, {
    code: 'SUBJECT_GROUP_PLAN_BFF_ROUTE_NOT_FOUND',
    message: 'Không tìm thấy thao tác Phụ lục I.',
  });
}

function createDocxResponse(
  contentDisposition: string,
  bytes: ArrayBuffer,
): Response {
  const headers = new Headers(authenticationNoStoreHeaders);

  headers.set('Content-Type', docxContentType);
  headers.set('Content-Disposition', contentDisposition);
  headers.set('X-Content-Type-Options', 'nosniff');

  return new Response(bytes, {
    status: 200,
    headers,
  });
}

async function readPl1ExportResponse(
  upstreamResponse: Response,
): Promise<Response> {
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
      code: `SUBJECT_GROUP_PLAN_EXPORT_HTTP_${upstreamResponse.status}`,
      message: 'Không thể xuất Phụ lục I.',
    });
  }

  if (upstreamResponse.status !== 200) {
    return jsonResponse(502, {
      code: 'SUBJECT_GROUP_PLAN_EXPORT_UPSTREAM_ERROR',
      message: 'Dịch vụ xuất Phụ lục I trả về phản hồi không hợp lệ.',
    });
  }

  const contentType = upstreamResponse.headers.get('content-type');

  if (
    contentType === null ||
    !contentType.toLowerCase().includes(docxContentType)
  ) {
    return jsonResponse(502, {
      code: 'SUBJECT_GROUP_PLAN_EXPORT_INVALID_CONTENT_TYPE',
      message: 'Dịch vụ xuất Phụ lục I không trả về tệp Word hợp lệ.',
    });
  }

  const contentDisposition =
    upstreamResponse.headers.get('content-disposition');

  if (
    contentDisposition === null ||
    !contentDisposition.toLowerCase().startsWith('attachment;') ||
    !contentDisposition.toLowerCase().includes('filename=')
  ) {
    return jsonResponse(502, {
      code: 'SUBJECT_GROUP_PLAN_EXPORT_INVALID_CONTENT_DISPOSITION',
      message: 'Dịch vụ xuất Phụ lục I không trả về tên tệp hợp lệ.',
    });
  }

  const bytes = await upstreamResponse.arrayBuffer();
  const signature = new Uint8Array(
    bytes,
    0,
    Math.min(bytes.byteLength, 2),
  );

  if (
    bytes.byteLength < 4 ||
    signature.length < 2 ||
    signature[0] !== 0x50 ||
    signature[1] !== 0x4b
  ) {
    return jsonResponse(502, {
      code: 'SUBJECT_GROUP_PLAN_EXPORT_INVALID_DOCX',
      message: 'Tệp Word nhận được từ dịch vụ xuất không hợp lệ.',
    });
  }

  return createDocxResponse(contentDisposition, bytes);
}

function isSupportedRequest(method: SupportedMethod, path: readonly string[]): boolean {
  if (method === 'POST' && path.length === 0) {
    return true;
  }

  if (
    method === 'GET' &&
    path.length === 1 &&
    (path[0] === 'workspace-context' || path[0] === 'source-candidates')
  ) {
    return true;
  }

  if (
    method === 'GET' &&
    path.length === 3 &&
    path[1] === 'exports' &&
    path[2] === 'pl1.docx'
  ) {
    return true;
  }

  if (path.length !== 2) {
    return false;
  }

  const action = path[1];

  if (
    method === 'GET' &&
    (action === 'detail' ||
      action === 'aggregation' ||
      action === 'structured-content')
  ) {
    return true;
  }

  if (
    method === 'POST' &&
    (action === 'sources' ||
      action === 'finalize' ||
      action === 'pl1-requirement-suggestions')
  ) {
    return true;
  }

  if (method === 'PATCH' && action === 'structured-content') {
    return true;
  }

  return method === 'PUT' && action === 'resolutions';
}

async function forward(
  request: Request,
  context: RouteContext,
  method: SupportedMethod,
): Promise<Response> {
  let sessionToken: string | null;

  try {
    sessionToken = await readSessionToken();
  } catch {
    return jsonResponse(500, {
      code: 'SUBJECT_GROUP_PLAN_SESSION_COOKIE_ERROR',
      message: 'Không thể đọc phiên đăng nhập.',
    });
  }

  if (sessionToken === null) {
    return authenticationRequired();
  }

  const params = await context.params;
  const path = params.path ?? [];
  const isPl1Export =
    method === 'GET' &&
    path.length === 3 &&
    path[1] === 'exports' &&
    path[2] === 'pl1.docx';

  if (!isSupportedRequest(method, path)) {
    return unsupportedRoute();
  }

  const upstreamPath =
    path.length === 0
      ? 'subject-group-plans'
      : `subject-group-plans/${path.map((segment) => encodeURIComponent(segment)).join('/')}`;

  const upstreamUrl = getUpstreamApiUrl(upstreamPath);
  upstreamUrl.search = new URL(request.url).search;

  const headers: Record<string, string> = {
    Accept: isPl1Export ? docxContentType : 'application/json',
    Authorization: `Bearer ${sessionToken}`,
  };

  const init: RequestInit = {
    method,
    headers,
    cache: 'no-store',
  };

  const isBodylessFinalize =
    method === 'POST' &&
    path.length === 2 &&
    path[1] === 'finalize';

  if (
    (method === 'POST' || method === 'PUT' || method === 'PATCH') &&
    !isBodylessFinalize
  ) {
    const body = await request.text();

    if (body.trim().length === 0) {
      return jsonResponse(400, {
        code: 'SUBJECT_GROUP_PLAN_REQUEST_INVALID',
        message: 'Thông tin Phụ lục I chưa hợp lệ.',
      });
    }

    headers['Content-Type'] = 'application/json';
    init.body = body;
  }

  let upstreamResponse: Response;

  try {
    upstreamResponse = await fetch(upstreamUrl, init);
  } catch {
    return jsonResponse(503, {
      code: 'SUBJECT_GROUP_PLAN_UPSTREAM_UNAVAILABLE',
      message: 'Dịch vụ Phụ lục I hiện không khả dụng.',
    });
  }

  if (isPl1Export) {
    return await readPl1ExportResponse(upstreamResponse);
  }

  if (upstreamResponse.status === 204) {
    return new Response(null, {
      status: 204,
      headers: authenticationNoStoreHeaders,
    });
  }

  const payload = await readJson(upstreamResponse);

  if (payload === null) {
    return jsonResponse(502, {
      code: 'SUBJECT_GROUP_PLAN_UPSTREAM_INVALID_RESPONSE',
      message: 'Dịch vụ Phụ lục I trả về phản hồi không hợp lệ.',
    });
  }

  return jsonResponse(upstreamResponse.status, payload);
}

export async function GET(request: Request, context: RouteContext): Promise<Response> {
  return await forward(request, context, 'GET');
}

export async function POST(request: Request, context: RouteContext): Promise<Response> {
  return await forward(request, context, 'POST');
}

export async function PUT(request: Request, context: RouteContext): Promise<Response> {
  return await forward(request, context, 'PUT');
}

export async function PATCH(request: Request, context: RouteContext): Promise<Response> {
  return await forward(request, context, 'PATCH');
}
