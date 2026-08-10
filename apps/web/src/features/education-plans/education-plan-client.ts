import type {
  CreateEducationPlanRequest,
  EducationPlan,
  EducationPlanConditions,
  EducationPlanDetail,
  EducationPlanStatus,
  UpdateEducationPlanConditionsRequest,
  UpdateEducationPlanContentRequest,
} from '@teaching-plan-ai/contracts';

type UnknownRecord = Record<string, unknown>;

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isEducationPlanStatus(value: unknown): value is EducationPlanStatus {
  return value === 'DRAFT' || value === 'FINALIZED';
}

function isEducationPlanConditions(value: unknown): value is EducationPlanConditions {
  if (!isRecord(value)) {
    return false;
  }

  const classSize = value['classSize'];

  return (
    (value['internetAccess'] === 'NONE' ||
      value['internetAccess'] === 'LIMITED' ||
      value['internetAccess'] === 'STABLE') &&
    (value['studentDeviceAccess'] === 'NONE' ||
      value['studentDeviceAccess'] === 'SHARED' ||
      value['studentDeviceAccess'] === 'MOST_STUDENTS' ||
      value['studentDeviceAccess'] === 'ONE_TO_ONE') &&
    typeof value['teacherDeviceAvailable'] === 'boolean' &&
    typeof value['classroomDisplayAvailable'] === 'boolean' &&
    typeof value['computerLabAvailable'] === 'boolean' &&
    (value['studentDigitalReadiness'] === 'LOW' ||
      value['studentDigitalReadiness'] === 'MIXED' ||
      value['studentDigitalReadiness'] === 'ADEQUATE' ||
      value['studentDigitalReadiness'] === 'HIGH') &&
    (classSize === null ||
      (typeof classSize === 'number' &&
        Number.isInteger(classSize) &&
        classSize >= 1 &&
        classSize <= 200)) &&
    typeof value['additionalNotes'] === 'string'
  );
}

function isEducationPlan(value: unknown): value is EducationPlan {
  if (!isRecord(value)) {
    return false;
  }

  return (
    typeof value['id'] === 'string' &&
    typeof value['title'] === 'string' &&
    typeof value['academicYear'] === 'string' &&
    typeof value['subjectName'] === 'string' &&
    typeof value['gradeLevel'] === 'number' &&
    isEducationPlanStatus(value['status']) &&
    typeof value['revision'] === 'number' &&
    typeof value['createdAt'] === 'string' &&
    typeof value['updatedAt'] === 'string' &&
    (typeof value['finalizedAt'] === 'string' || value['finalizedAt'] === null)
  );
}

function isEducationPlanDetail(value: unknown): value is EducationPlanDetail {
  return (
    isEducationPlan(value) &&
    isRecord(value) &&
    (typeof value['contentText'] === 'string' || value['contentText'] === null) &&
    (value['conditions'] === null || isEducationPlanConditions(value['conditions']))
  );
}

async function readJson(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

export class EducationPlanRequestError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);

    this.name = 'EducationPlanRequestError';
    this.status = status;
    this.code = code;
  }
}

function createRequestError(response: Response, payload: unknown): EducationPlanRequestError {
  let code = `EDUCATION_PLAN_HTTP_${response.status}`;
  let message = 'Không thể xử lý Kế hoạch giáo dục.';

  if (isRecord(payload)) {
    if (typeof payload['code'] === 'string') {
      code = payload['code'];
    }

    if (typeof payload['message'] === 'string') {
      message = payload['message'];
    }
  }

  return new EducationPlanRequestError(response.status, code, message);
}

export async function listEducationPlans(): Promise<readonly EducationPlan[]> {
  const response = await fetch('/api/education-plans', {
    method: 'GET',
    headers: {
      Accept: 'application/json',
    },
    cache: 'no-store',
    credentials: 'same-origin',
  });

  const payload = await readJson(response);

  if (!response.ok) {
    throw createRequestError(response, payload);
  }

  if (!Array.isArray(payload) || !payload.every(isEducationPlan)) {
    throw new EducationPlanRequestError(
      502,
      'EDUCATION_PLAN_INVALID_RESPONSE',
      'Danh sách Kế hoạch giáo dục nhận được không hợp lệ.',
    );
  }

  return payload;
}

export async function createEducationPlan(
  input: CreateEducationPlanRequest,
): Promise<EducationPlan> {
  const response = await fetch('/api/education-plans', {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(input),
    cache: 'no-store',
    credentials: 'same-origin',
  });

  const payload = await readJson(response);

  if (!response.ok) {
    throw createRequestError(response, payload);
  }

  if (!isEducationPlan(payload)) {
    throw new EducationPlanRequestError(
      502,
      'EDUCATION_PLAN_INVALID_RESPONSE',
      'Kế hoạch giáo dục vừa tạo có dữ liệu không hợp lệ.',
    );
  }

  return payload;
}

export async function getEducationPlan(id: string): Promise<EducationPlanDetail> {
  const response = await fetch(`/api/education-plans/${encodeURIComponent(id)}`, {
    method: 'GET',
    headers: {
      Accept: 'application/json',
    },
    cache: 'no-store',
    credentials: 'same-origin',
  });

  const payload = await readJson(response);

  if (!response.ok) {
    throw createRequestError(response, payload);
  }

  if (!isEducationPlanDetail(payload)) {
    throw new EducationPlanRequestError(
      502,
      'EDUCATION_PLAN_INVALID_RESPONSE',
      'Nội dung Kế hoạch giáo dục nhận được không hợp lệ.',
    );
  }

  return payload;
}

export async function updateEducationPlanContent(
  id: string,
  input: UpdateEducationPlanContentRequest,
): Promise<EducationPlanDetail> {
  const response = await fetch(`/api/education-plans/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(input),
    cache: 'no-store',
    credentials: 'same-origin',
  });

  const payload = await readJson(response);

  if (!response.ok) {
    throw createRequestError(response, payload);
  }

  if (!isEducationPlanDetail(payload)) {
    throw new EducationPlanRequestError(
      502,
      'EDUCATION_PLAN_INVALID_RESPONSE',
      'Kế hoạch giáo dục sau khi lưu có dữ liệu không hợp lệ.',
    );
  }

  return payload;
}

export async function updateEducationPlanConditions(
  id: string,
  input: UpdateEducationPlanConditionsRequest,
): Promise<EducationPlanDetail> {
  const response = await fetch(`/api/education-plans/${encodeURIComponent(id)}/conditions`, {
    method: 'PATCH',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(input),
    cache: 'no-store',
    credentials: 'same-origin',
  });

  const payload = await readJson(response);

  if (!response.ok) {
    throw createRequestError(response, payload);
  }

  if (!isEducationPlanDetail(payload)) {
    throw new EducationPlanRequestError(
      502,
      'EDUCATION_PLAN_INVALID_RESPONSE',
      'Điều kiện thực tế sau khi lưu có dữ liệu không hợp lệ.',
    );
  }

  return payload;
}

export const educationPlanDocxMaximumFileSizeBytes = 10 * 1024 * 1024;

export async function importEducationPlanDocx(
  id: string,
  file: File,
): Promise<EducationPlanDetail> {
  if (
    file.size <= 0 ||
    file.size > educationPlanDocxMaximumFileSizeBytes ||
    !file.name.toLowerCase().endsWith('.docx')
  ) {
    throw new EducationPlanRequestError(
      400,
      'EDUCATION_PLAN_DOCUMENT_INVALID',
      'Chỉ chấp nhận file .docx có dung lượng không quá 10 MB.',
    );
  }

  const formData = new FormData();

  formData.append('file', file, file.name);

  const response = await fetch(`/api/education-plans/${encodeURIComponent(id)}/import-docx`, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
    },
    body: formData,
    cache: 'no-store',
    credentials: 'same-origin',
  });

  const payload = await readJson(response);

  if (!response.ok) {
    throw createRequestError(response, payload);
  }

  if (!isEducationPlanDetail(payload)) {
    throw new EducationPlanRequestError(
      502,
      'EDUCATION_PLAN_INVALID_RESPONSE',
      'Kế hoạch giáo dục sau khi nhập Word có dữ liệu không hợp lệ.',
    );
  }

  return payload;
}
