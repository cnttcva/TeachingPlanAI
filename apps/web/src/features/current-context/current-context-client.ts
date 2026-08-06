import type { CurrentContext } from '@teaching-plan-ai/contracts';

import { isCurrentContext } from './current-context-contract';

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

export class CurrentContextRequestError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);

    this.name = 'CurrentContextRequestError';
    this.status = status;
    this.code = code;
  }
}

export async function fetchCurrentContext(signal?: AbortSignal): Promise<CurrentContext> {
  const requestInit: RequestInit = {
    method: 'GET',
    headers: {
      Accept: 'application/json',
    },
    cache: 'no-store',
  };

  if (signal !== undefined) {
    requestInit.signal = signal;
  }

  const response = await fetch('/api/current-context', requestInit);
  const payload = await readJson(response);

  if (!response.ok) {
    let code = `CURRENT_CONTEXT_HTTP_${response.status}`;
    let message = 'Không thể tải Current Context.';

    if (isRecord(payload)) {
      if (typeof payload['code'] === 'string') {
        code = payload['code'];
      }

      if (typeof payload['message'] === 'string') {
        message = payload['message'];
      }
    }

    throw new CurrentContextRequestError(response.status, code, message);
  }

  if (!isCurrentContext(payload)) {
    throw new CurrentContextRequestError(
      502,
      'CURRENT_CONTEXT_INVALID_RESPONSE',
      'Current Context nhận được không hợp lệ.',
    );
  }

  return payload;
}
