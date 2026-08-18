import type {
  SchoolAdministrationMemberImportConfirmResult,
  SchoolAdministrationMemberImportIssue,
  SchoolAdministrationMemberImportPreview,
  SchoolAdministrationMemberImportPreviewRow,
} from '@teaching-plan-ai/contracts';

type UnknownRecord = Record<string, unknown>;

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isIssue(value: unknown): value is SchoolAdministrationMemberImportIssue {
  return (
    isRecord(value) &&
    typeof value['code'] === 'string' &&
    typeof value['message'] === 'string'
  );
}

function isPreviewRow(value: unknown): value is SchoolAdministrationMemberImportPreviewRow {
  return (
    isRecord(value) &&
    Number.isInteger(value['rowNumber']) &&
    typeof value['displayName'] === 'string' &&
    typeof value['email'] === 'string' &&
    Array.isArray(value['roleCodes']) &&
    value['roleCodes'].every((roleCode) => typeof roleCode === 'string') &&
    typeof value['subjectGroupName'] === 'string' &&
    Array.isArray(value['issues']) &&
    value['issues'].every(isIssue)
  );
}

function isPreview(value: unknown): value is SchoolAdministrationMemberImportPreview {
  return (
    isRecord(value) &&
    Number.isInteger(value['totalRows']) &&
    Number.isInteger(value['validRows']) &&
    Number.isInteger(value['invalidRows']) &&
    typeof value['canImport'] === 'boolean' &&
    Array.isArray(value['issues']) &&
    value['issues'].every(isIssue) &&
    Array.isArray(value['rows']) &&
    value['rows'].every(isPreviewRow)
  );
}

function isConfirmResult(value: unknown): value is SchoolAdministrationMemberImportConfirmResult {
  return (
    isRecord(value) &&
    Number.isInteger(value['importedCount']) &&
    Array.isArray(value['credentials']) &&
    value['credentials'].every(
      (credential) =>
        isRecord(credential) &&
        typeof credential['displayName'] === 'string' &&
        typeof credential['email'] === 'string' &&
        typeof credential['temporaryPassword'] === 'string',
    )
  );
}

async function readJson(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

export class SchoolAdministrationMemberImportRequestError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = 'SchoolAdministrationMemberImportRequestError';
    this.status = status;
    this.code = code;
  }
}

async function requestImport<T>(
  action: 'preview' | 'confirm',
  file: File,
  validate: (value: unknown) => value is T,
): Promise<T> {
  const formData = new FormData();
  formData.append('file', file, file.name);

  const response = await fetch(`/api/administration/member-import/${action}`, {
    method: 'POST',
    body: formData,
    cache: 'no-store',
    credentials: 'same-origin',
    headers: {
      Accept: 'application/json',
    },
  });

  const payload = await readJson(response);

  if (!response.ok) {
    const code =
      isRecord(payload) && typeof payload['code'] === 'string'
        ? payload['code']
        : `SCHOOL_ADMINISTRATION_MEMBER_IMPORT_HTTP_${response.status}`;

    const message =
      isRecord(payload) && typeof payload['message'] === 'string'
        ? payload['message']
        : 'Không thể hoàn tất thao tác import thành viên nhà trường.';

    throw new SchoolAdministrationMemberImportRequestError(
      response.status,
      code,
      message,
    );
  }

  if (!validate(payload)) {
    throw new SchoolAdministrationMemberImportRequestError(
      502,
      'SCHOOL_ADMINISTRATION_MEMBER_IMPORT_INVALID_RESPONSE',
      'Dữ liệu import thành viên nhận được không hợp lệ.',
    );
  }

  return payload;
}

export function previewSchoolAdministrationMembers(
  file: File,
): Promise<SchoolAdministrationMemberImportPreview> {
  return requestImport('preview', file, isPreview);
}

export function confirmSchoolAdministrationMembers(
  file: File,
): Promise<SchoolAdministrationMemberImportConfirmResult> {
  return requestImport('confirm', file, isConfirmResult);
}
