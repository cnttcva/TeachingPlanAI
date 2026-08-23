import type {
  SchoolAiConfiguration,
  UpdateSchoolAiConfigurationRequest,
} from '@teaching-plan-ai/contracts';

type UnknownRecord = Record<string, unknown>;

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isSchoolAiConfiguration(value: unknown): value is SchoolAiConfiguration {
  if (
    !isRecord(value) ||
    value['provider'] !== 'GEMINI' ||
    typeof value['configured'] !== 'boolean'
  ) {
    return false;
  }

  if (value['configured'] === false) {
    return (
      value['model'] === null &&
      value['status'] === null &&
      value['revision'] === null &&
      value['updatedAt'] === null
    );
  }

  return (
    typeof value['model'] === 'string' &&
    value['model'].trim().length > 0 &&
    (value['status'] === 'ACTIVE' || value['status'] === 'DISABLED') &&
    Number.isInteger(value['revision']) &&
    Number(value['revision']) >= 1 &&
    typeof value['updatedAt'] === 'string' &&
    value['updatedAt'].trim().length > 0
  );
}

async function readJson(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

export class SchoolAiConfigurationRequestError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = 'SchoolAiConfigurationRequestError';
    this.status = status;
    this.code = code;
  }
}

async function requestSchoolAiConfiguration(init: RequestInit): Promise<SchoolAiConfiguration> {
  const response = await fetch('/api/administration/ai-configuration', {
    ...init,
    cache: 'no-store',
    credentials: 'same-origin',
  });

  const payload = await readJson(response);

  if (!response.ok) {
    const code =
      isRecord(payload) && typeof payload['code'] === 'string'
        ? payload['code']
        : `SCHOOL_AI_CONFIGURATION_HTTP_${response.status}`;

    const message =
      isRecord(payload) && typeof payload['message'] === 'string'
        ? payload['message']
        : 'Không thể hoàn tất yêu cầu cấu hình AI.';

    throw new SchoolAiConfigurationRequestError(response.status, code, message);
  }

  if (!isSchoolAiConfiguration(payload)) {
    throw new SchoolAiConfigurationRequestError(
      502,
      'SCHOOL_AI_CONFIGURATION_INVALID_RESPONSE',
      'Dữ liệu cấu hình AI nhận được không hợp lệ.',
    );
  }

  return payload;
}

export function getSchoolAiConfiguration(): Promise<SchoolAiConfiguration> {
  return requestSchoolAiConfiguration({
    method: 'GET',
    headers: {
      Accept: 'application/json',
    },
  });
}

export function updateSchoolAiConfiguration(
  input: UpdateSchoolAiConfigurationRequest,
): Promise<SchoolAiConfiguration> {
  return requestSchoolAiConfiguration({
    method: 'PUT',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(input),
  });
}
