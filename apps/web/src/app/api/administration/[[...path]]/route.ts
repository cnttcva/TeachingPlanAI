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

function authenticationRequired(): Response {
  return jsonResponse(401, {
    code: 'AUTHENTICATION_REQUIRED',
    message: 'Authentication is required.',
  });
}

function unsupportedRoute(): Response {
  return jsonResponse(404, {
    code: 'SCHOOL_ADMINISTRATION_BFF_ROUTE_NOT_FOUND',
    message: 'Không tìm thấy thao tác quản trị nhà trường.',
  });
}

function isSupportedRequest(method: SupportedMethod, path: readonly string[]): boolean {
  if (
    method === 'GET' &&
    ((path.length === 1 && (path[0] === 'workspace' || path[0] === 'ai-configuration')) ||
      (path.length === 2 && path[0] === 'subject-groups' && path[1] === 'options'))
  ) {
    return true;
  }

  if (
    method === 'POST' &&
    ((path.length === 1 && (path[0] === 'members' || path[0] === 'subject-groups')) ||
      (path.length === 3 && path[0] === 'members' && path[2] === 'reset-password'))
  ) {
    return true;
  }

  if (
    method === 'PATCH' &&
    path.length === 3 &&
    path[0] === 'members' &&
    (path[2] === 'status' || path[2] === 'identity')
  ) {
    return true;
  }

  if (
    method === 'PUT' &&
    ((path.length === 1 && path[0] === 'ai-configuration') ||
      (path.length === 3 &&
        path[0] === 'members' &&
        (path[2] === 'roles' || path[2] === 'subject-group')))
  ) {
    return true;
  }

  return method === 'PATCH' && path.length === 2 && path[0] === 'subject-groups';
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
      code: 'SCHOOL_ADMINISTRATION_SESSION_COOKIE_ERROR',
      message: 'Không thể đọc phiên đăng nhập.',
    });
  }

  if (sessionToken === null) {
    return authenticationRequired();
  }

  const params = await context.params;
  const path = params.path ?? [];

  if (!isSupportedRequest(method, path)) {
    return unsupportedRoute();
  }

  const upstreamPath = `administration/${path.map((segment) => encodeURIComponent(segment)).join('/')}`;

  const headers: Record<string, string> = {
    Accept: 'application/json',
    Authorization: `Bearer ${sessionToken}`,
  };

  const init: RequestInit = {
    method,
    headers,
    cache: 'no-store',
  };

  if (method !== 'GET') {
    const body = await request.text();

    if (body.trim().length === 0) {
      return jsonResponse(400, {
        code: 'SCHOOL_ADMINISTRATION_REQUEST_INVALID',
        message: 'Thông tin quản trị chưa hợp lệ.',
      });
    }

    headers['Content-Type'] = 'application/json';
    init.body = body;
  }

  let upstreamResponse: Response;

  try {
    upstreamResponse = await fetch(getUpstreamApiUrl(upstreamPath), init);
  } catch {
    return jsonResponse(503, {
      code: 'SCHOOL_ADMINISTRATION_UPSTREAM_UNAVAILABLE',
      message: 'Dịch vụ quản trị nhà trường hiện không khả dụng.',
    });
  }

  const payload = await readJson(upstreamResponse);

  if (!isRecord(payload)) {
    return jsonResponse(502, {
      code: 'SCHOOL_ADMINISTRATION_UPSTREAM_INVALID_RESPONSE',
      message: 'Dịch vụ quản trị nhà trường trả về dữ liệu không hợp lệ.',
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
