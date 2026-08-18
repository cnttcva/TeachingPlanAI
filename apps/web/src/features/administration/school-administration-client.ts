import type {
  AssignSchoolAdministrationSubjectGroupRequest,
  CreateSchoolAdministrationMemberRequest,
  CreateSchoolAdministrationSubjectGroupRequest,
  ReplaceSchoolAdministrationMemberRolesRequest,
  ResetSchoolAdministrationMemberPasswordRequest,
  SchoolAdministrationMember,
  SchoolAdministrationRole,
  SchoolAdministrationSubjectGroup,
  SchoolAdministrationWorkspace,
  UpdateSchoolAdministrationMemberIdentityRequest,
  UpdateSchoolAdministrationMembershipStatusRequest,
  UpdateSchoolAdministrationSubjectGroupRequest,
} from '@teaching-plan-ai/contracts';

type UnknownRecord = Record<string, unknown>;

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function hasString(record: UnknownRecord, key: string): boolean {
  return typeof record[key] === 'string';
}

function isRole(value: unknown): value is SchoolAdministrationRole {
  return (
    isRecord(value) &&
    hasString(value, 'id') &&
    hasString(value, 'code') &&
    hasString(value, 'name')
  );
}

function isSubjectGroup(value: unknown): value is SchoolAdministrationSubjectGroup {
  return (
    isRecord(value) &&
    hasString(value, 'id') &&
    hasString(value, 'name') &&
    (value['status'] === 'ACTIVE' || value['status'] === 'ARCHIVED') &&
    Number.isInteger(value['revision']) &&
    Number(value['revision']) >= 1
  );
}

function isMember(value: unknown): value is SchoolAdministrationMember {
  if (
    !isRecord(value) ||
    !hasString(value, 'membershipId') ||
    !hasString(value, 'userId') ||
    !hasString(value, 'email') ||
    !hasString(value, 'displayName') ||
    !Number.isInteger(value['membershipRevision']) ||
    Number(value['membershipRevision']) < 1 ||
    !Number.isInteger(value['userRevision']) ||
    Number(value['userRevision']) < 1 ||
    (value['membershipStatus'] !== 'ACTIVE' &&
      value['membershipStatus'] !== 'SUSPENDED' &&
      value['membershipStatus'] !== 'ENDED') ||
    !Array.isArray(value['roles'])
  ) {
    return false;
  }

  if (!value['roles'].every(isRole)) {
    return false;
  }

  const subjectGroup = value['subjectGroup'];

  return subjectGroup === null || isSubjectGroup(subjectGroup);
}

function isWorkspace(value: unknown): value is SchoolAdministrationWorkspace {
  if (!isRecord(value)) {
    return false;
  }

  const schoolUnit = value['schoolUnit'];

  return (
    isRecord(schoolUnit) &&
    hasString(schoolUnit, 'id') &&
    hasString(schoolUnit, 'code') &&
    hasString(schoolUnit, 'name') &&
    Array.isArray(value['assignableRoles']) &&
    value['assignableRoles'].every(isRole) &&
    Array.isArray(value['subjectGroups']) &&
    value['subjectGroups'].every(isSubjectGroup) &&
    Array.isArray(value['members']) &&
    value['members'].every(isMember)
  );
}

async function readJson(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

export class SchoolAdministrationRequestError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = 'SchoolAdministrationRequestError';
    this.status = status;
    this.code = code;
  }
}

async function requestWorkspace(path: string, init: RequestInit): Promise<SchoolAdministrationWorkspace> {
  const response = await fetch(path, {
    ...init,
    cache: 'no-store',
    credentials: 'same-origin',
  });

  const payload = await readJson(response);

  if (!response.ok) {
    const code =
      isRecord(payload) && typeof payload['code'] === 'string'
        ? payload['code']
        : `SCHOOL_ADMINISTRATION_HTTP_${response.status}`;

    const message =
      isRecord(payload) && typeof payload['message'] === 'string'
        ? payload['message']
        : 'Không thể hoàn tất yêu cầu quản trị nhà trường.';

    throw new SchoolAdministrationRequestError(response.status, code, message);
  }

  if (!isWorkspace(payload)) {
    throw new SchoolAdministrationRequestError(
      502,
      'SCHOOL_ADMINISTRATION_INVALID_RESPONSE',
      'Dữ liệu quản trị nhà trường nhận được không hợp lệ.',
    );
  }

  return payload;
}

export function getSchoolAdministrationWorkspace(): Promise<SchoolAdministrationWorkspace> {
  return requestWorkspace('/api/administration/workspace', {
    method: 'GET',
    headers: {
      Accept: 'application/json',
    },
  });
}

export function createSchoolAdministrationMember(
  input: CreateSchoolAdministrationMemberRequest,
): Promise<SchoolAdministrationWorkspace> {
  return requestWorkspace('/api/administration/members', {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(input),
  });
}

export function updateSchoolAdministrationMemberIdentity(
  membershipId: string,
  input: UpdateSchoolAdministrationMemberIdentityRequest,
): Promise<SchoolAdministrationWorkspace> {
  return requestWorkspace(
    `/api/administration/members/${encodeURIComponent(membershipId)}/identity`,
    {
      method: 'PATCH',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(input),
    },
  );
}

export function resetSchoolAdministrationMemberPassword(
  membershipId: string,
  input: ResetSchoolAdministrationMemberPasswordRequest,
): Promise<SchoolAdministrationWorkspace> {
  return requestWorkspace(
    `/api/administration/members/${encodeURIComponent(membershipId)}/reset-password`,
    {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(input),
    },
  );
}

export function updateSchoolAdministrationMembershipStatus(
  membershipId: string,
  input: UpdateSchoolAdministrationMembershipStatusRequest,
): Promise<SchoolAdministrationWorkspace> {
  return requestWorkspace(
    `/api/administration/members/${encodeURIComponent(membershipId)}/status`,
    {
      method: 'PATCH',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(input),
    },
  );
}

export function replaceSchoolAdministrationMemberRoles(
  membershipId: string,
  input: ReplaceSchoolAdministrationMemberRolesRequest,
): Promise<SchoolAdministrationWorkspace> {
  return requestWorkspace(
    `/api/administration/members/${encodeURIComponent(membershipId)}/roles`,
    {
      method: 'PUT',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(input),
    },
  );
}

export function assignSchoolAdministrationSubjectGroup(
  membershipId: string,
  input: AssignSchoolAdministrationSubjectGroupRequest,
): Promise<SchoolAdministrationWorkspace> {
  return requestWorkspace(
    `/api/administration/members/${encodeURIComponent(membershipId)}/subject-group`,
    {
      method: 'PUT',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(input),
    },
  );
}

export function createSchoolAdministrationSubjectGroup(
  input: CreateSchoolAdministrationSubjectGroupRequest,
): Promise<SchoolAdministrationWorkspace> {
  return requestWorkspace('/api/administration/subject-groups', {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(input),
  });
}

export function updateSchoolAdministrationSubjectGroup(
  subjectGroupId: string,
  input: UpdateSchoolAdministrationSubjectGroupRequest,
): Promise<SchoolAdministrationWorkspace> {
  return requestWorkspace(
    `/api/administration/subject-groups/${encodeURIComponent(subjectGroupId)}`,
    {
      method: 'PATCH',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(input),
    },
  );
}