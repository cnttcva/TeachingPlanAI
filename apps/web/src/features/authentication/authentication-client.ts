type UnknownRecord = Record<string, unknown>;

export interface LoginInput {
  readonly email: string;
  readonly password: string;
  readonly schoolUnitCode: string;
}

export interface ChangePasswordInput {
  readonly currentPassword: string;
  readonly newPassword: string;
  readonly confirmPassword: string;
}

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

export class AuthenticationRequestError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);

    this.name = 'AuthenticationRequestError';
    this.status = status;
    this.code = code;
  }
}

export async function login(input: LoginInput): Promise<void> {
  const response = await fetch('/api/authentication/login', {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(input),
    cache: 'no-store',
    credentials: 'same-origin',
  });

  if (response.status === 204) {
    return;
  }

  const payload = await readJson(response);

  let code = `AUTHENTICATION_HTTP_${response.status}`;
  let message = 'Không thể đăng nhập vào Teaching Plan AI.';

  if (isRecord(payload)) {
    if (typeof payload['code'] === 'string') {
      code = payload['code'];
    }

    if (typeof payload['message'] === 'string') {
      message = payload['message'];
    }
  }

  throw new AuthenticationRequestError(response.status, code, message);
}

export async function changePassword(input: ChangePasswordInput): Promise<void> {
  const response = await fetch('/api/authentication/change-password', {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(input),
    cache: 'no-store',
    credentials: 'same-origin',
  });

  if (response.status === 204) {
    return;
  }

  const payload = await readJson(response);

  let code = `AUTHENTICATION_HTTP_${response.status}`;
  let message = 'Không thể đổi mật khẩu.';

  if (isRecord(payload)) {
    if (typeof payload['code'] === 'string') {
      code = payload['code'];
    }

    if (typeof payload['message'] === 'string') {
      message = payload['message'];
    }
  }

  throw new AuthenticationRequestError(response.status, code, message);
}

export async function logout(): Promise<void> {
  const response = await fetch('/api/authentication/logout', {
    method: 'POST',
    headers: {
      Accept: 'application/json',
    },
    cache: 'no-store',
    credentials: 'same-origin',
  });

  if (response.status === 204) {
    return;
  }

  const payload = await readJson(response);

  let code = `AUTHENTICATION_HTTP_${response.status}`;
  let message = 'Không thể đăng xuất khỏi Teaching Plan AI.';

  if (isRecord(payload)) {
    if (typeof payload['code'] === 'string') {
      code = payload['code'];
    }

    if (typeof payload['message'] === 'string') {
      message = payload['message'];
    }
  }

  throw new AuthenticationRequestError(response.status, code, message);
}
