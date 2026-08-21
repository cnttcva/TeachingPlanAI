import type {
  CreateEducationPlanRequest,
  CreateEducationPlanRevisionRequestRequest,
  EducationPlan,
  EducationPlanConditions,
  EducationPlanDigitalCompetencySuggestionResult,
  EducationPlanDetail,
  EducationPlanDocxImportPreview,
  EducationPlanRevisionRequest,
  EducationPlanStatus,
  EducationPlanStructuredContent,
  EducationPlanStructuredContentSnapshot,
  UpdateEducationPlanConditionsRequest,
  UpdateEducationPlanContentRequest,
  UpdateEducationPlanStructuredContentRequest,
  UpdateEducationPlanSummaryRequest,
  EducationPlanPedagogicalSuggestionResult,
  EducationPlanPedagogicalReviewRun,
  UpdateEducationPlanPedagogicalSuggestionReviewRequest,
  EducationPlanAiEducationOpportunityResult,
  EducationPlanAiEducationReviewRun,
  GenerateEducationPlanAiEducationSuggestionsRequest,
  UpdateEducationPlanAiEducationSuggestionReviewRequest,
  SchoolAdministrationSubjectGroupOptions,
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
    (typeof value['previousPlanId'] === 'string' || value['previousPlanId'] === null) &&
    typeof value['planVersion'] === 'number' &&
    Number.isInteger(value['planVersion']) &&
    value['planVersion'] >= 1 &&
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

function isEducationPlanRevisionRequest(value: unknown): value is EducationPlanRevisionRequest {
  if (!isRecord(value)) {
    return false;
  }

  return (
    typeof value['id'] === 'string' &&
    typeof value['sourceEducationPlanId'] === 'string' &&
    typeof value['sourcePlanRevision'] === 'number' &&
    Number.isInteger(value['sourcePlanRevision']) &&
    value['sourcePlanRevision'] >= 1 &&
    typeof value['sourceFinalizedAt'] === 'string' &&
    typeof value['subjectGroupId'] === 'string' &&
    typeof value['requesterMembershipId'] === 'string' &&
    typeof value['reason'] === 'string' &&
    (value['status'] === 'PENDING' ||
      value['status'] === 'APPROVED' ||
      value['status'] === 'REJECTED') &&
    (typeof value['reviewerMembershipId'] === 'string' ||
      value['reviewerMembershipId'] === null) &&
    (typeof value['decisionNote'] === 'string' || value['decisionNote'] === null) &&
    (typeof value['decidedAt'] === 'string' || value['decidedAt'] === null) &&
    (typeof value['replacementEducationPlanId'] === 'string' ||
      value['replacementEducationPlanId'] === null) &&
    typeof value['revision'] === 'number' &&
    Number.isInteger(value['revision']) &&
    value['revision'] >= 1 &&
    typeof value['createdAt'] === 'string' &&
    typeof value['updatedAt'] === 'string'
  );
}

function isSchoolAdministrationSubjectGroupOptions(
  value: unknown,
): value is SchoolAdministrationSubjectGroupOptions {
  if (!isRecord(value) || !Array.isArray(value['subjectGroups'])) {
    return false;
  }

  return value['subjectGroups'].every(
    (group) =>
      isRecord(group) &&
      typeof group['id'] === 'string' &&
      typeof group['name'] === 'string' &&
      group['name'].trim().length > 0,
  );
}

function isStructuredContentString(value: unknown): value is string {
  return typeof value === 'string';
}

function isStructuredPeriods(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 999;
}

function isPl3DistributionItem(value: unknown): boolean {
  if (!isRecord(value)) {
    return false;
  }

  return (
    isStructuredContentString(value['lessonName']) &&
    isStructuredPeriods(value['periods']) &&
    isStructuredContentString(value['timing']) &&
    isStructuredContentString(value['teachingEquipment']) &&
    isStructuredContentString(value['teachingLocation'])
  );
}

function isPl3ElectiveTopicItem(value: unknown): boolean {
  if (!isRecord(value)) {
    return false;
  }

  return (
    isStructuredContentString(value['topicName']) &&
    isStructuredPeriods(value['periods']) &&
    isStructuredContentString(value['timing']) &&
    isStructuredContentString(value['teachingEquipment']) &&
    isStructuredContentString(value['teachingLocation'])
  );
}

function isEducationPlanStructuredContent(value: unknown): value is EducationPlanStructuredContent {
  if (!isRecord(value)) {
    return false;
  }

  const distribution = value['distribution'];
  const electiveTopics = value['electiveTopics'];
  const otherDuties = value['otherDuties'];

  return (
    value['schemaVersion'] === 'PL3/v1' &&
    Array.isArray(distribution) &&
    distribution.every(isPl3DistributionItem) &&
    Array.isArray(electiveTopics) &&
    electiveTopics.every(isPl3ElectiveTopicItem) &&
    Array.isArray(otherDuties) &&
    otherDuties.every(isStructuredContentString)
  );
}

function isEducationPlanStructuredContentSnapshot(
  value: unknown,
): value is EducationPlanStructuredContentSnapshot {
  if (!isRecord(value)) {
    return false;
  }

  return (
    typeof value['educationPlanId'] === 'string' &&
    typeof value['planRevision'] === 'number' &&
    Number.isInteger(value['planRevision']) &&
    value['planRevision'] >= 1 &&
    isEducationPlanStatus(value['planStatus']) &&
    (value['structuredContent'] === null ||
      isEducationPlanStructuredContent(value['structuredContent']))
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

export async function updateEducationPlanSummary(
  id: string,
  input: UpdateEducationPlanSummaryRequest,
): Promise<EducationPlan> {
  const response = await fetch(`/api/education-plans/${encodeURIComponent(id)}/summary`, {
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

  if (!isEducationPlan(payload)) {
    throw new EducationPlanRequestError(
      502,
      'EDUCATION_PLAN_INVALID_RESPONSE',
      'Kế hoạch giáo dục sau khi sửa có dữ liệu không hợp lệ.',
    );
  }

  return payload;
}

export async function deleteEducationPlan(id: string): Promise<void> {
  const response = await fetch(`/api/education-plans/${encodeURIComponent(id)}`, {
    method: 'DELETE',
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

  if (!response.ok) {
    throw createRequestError(response, payload);
  }

  throw new EducationPlanRequestError(
    502,
    'EDUCATION_PLAN_INVALID_RESPONSE',
    'Phản hồi xóa Kế hoạch giáo dục không hợp lệ.',
  );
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

export async function getEducationPlanRevisionRequests(
  id: string,
): Promise<readonly EducationPlanRevisionRequest[]> {
  const response = await fetch(
    `/api/education-plans/${encodeURIComponent(id)}/revision-requests`,
    {
      method: 'GET',
      headers: {
        Accept: 'application/json',
      },
      cache: 'no-store',
      credentials: 'same-origin',
    },
  );

  const payload = await readJson(response);

  if (!response.ok) {
    throw createRequestError(response, payload);
  }

  if (!Array.isArray(payload) || !payload.every(isEducationPlanRevisionRequest)) {
    throw new EducationPlanRequestError(
      502,
      'EDUCATION_PLAN_REVISION_INVALID_RESPONSE',
      'Lịch sử yêu cầu điều chỉnh nhận được không hợp lệ.',
    );
  }

  return payload;
}

export async function createEducationPlanRevisionRequest(
  id: string,
  input: CreateEducationPlanRevisionRequestRequest,
): Promise<EducationPlanRevisionRequest> {
  const response = await fetch(
    `/api/education-plans/${encodeURIComponent(id)}/revision-requests`,
    {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(input),
      cache: 'no-store',
      credentials: 'same-origin',
    },
  );

  const payload = await readJson(response);

  if (!response.ok) {
    throw createRequestError(response, payload);
  }

  if (!isEducationPlanRevisionRequest(payload)) {
    throw new EducationPlanRequestError(
      502,
      'EDUCATION_PLAN_REVISION_INVALID_RESPONSE',
      'Yêu cầu điều chỉnh nhận được không hợp lệ.',
    );
  }

  return payload;
}
export async function getEducationPlanStructuredContent(
  id: string,
): Promise<EducationPlanStructuredContentSnapshot> {
  const response = await fetch(
    `/api/education-plans/${encodeURIComponent(id)}/structured-content`,
    {
      method: 'GET',
      headers: {
        Accept: 'application/json',
      },
      cache: 'no-store',
      credentials: 'same-origin',
    },
  );

  const payload = await readJson(response);

  if (!response.ok) {
    throw createRequestError(response, payload);
  }

  if (!isEducationPlanStructuredContentSnapshot(payload)) {
    throw new EducationPlanRequestError(
      502,
      'EDUCATION_PLAN_STRUCTURED_CONTENT_INVALID_RESPONSE',
      'Dữ liệu cấu trúc Phụ lục III nhận được không hợp lệ.',
    );
  }

  return payload;
}

export async function updateEducationPlanStructuredContent(
  id: string,
  input: UpdateEducationPlanStructuredContentRequest,
): Promise<EducationPlanStructuredContentSnapshot> {
  const response = await fetch(
    `/api/education-plans/${encodeURIComponent(id)}/structured-content`,
    {
      method: 'PATCH',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(input),
      cache: 'no-store',
      credentials: 'same-origin',
    },
  );

  const payload = await readJson(response);

  if (!response.ok) {
    throw createRequestError(response, payload);
  }

  if (!isEducationPlanStructuredContentSnapshot(payload)) {
    throw new EducationPlanRequestError(
      502,
      'EDUCATION_PLAN_STRUCTURED_CONTENT_INVALID_RESPONSE',
      'Dữ liệu cấu trúc Phụ lục III sau khi lưu không hợp lệ.',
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

export async function getSchoolSubjectGroupOptions(): Promise<SchoolAdministrationSubjectGroupOptions> {
  const response = await fetch('/api/administration/subject-groups/options', {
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

  if (!isSchoolAdministrationSubjectGroupOptions(payload)) {
    throw new EducationPlanRequestError(
      502,
      'EDUCATION_PLAN_SUBJECT_GROUP_OPTIONS_INVALID_RESPONSE',
      'Danh sách tổ chuyên môn nhận được không hợp lệ.',
    );
  }

  return payload;
}

export async function updateEducationPlanAdministrativeMetadata(
  id: string,
  input: {
    readonly subjectGroupName: string | null;
    readonly signingPlace: string | null;
    readonly signingDate: string | null;
  },
): Promise<EducationPlanDetail> {
  const response = await fetch(
    `/api/education-plans/${encodeURIComponent(id)}/administrative-metadata`,
    {
      method: 'PATCH',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(input),
      cache: 'no-store',
      credentials: 'same-origin',
    },
  );

  const payload = await readJson(response);

  if (!response.ok) {
    throw createRequestError(response, payload);
  }

  if (!isEducationPlanDetail(payload)) {
    throw new EducationPlanRequestError(
      502,
      'EDUCATION_PLAN_INVALID_RESPONSE',
      'Thông tin hành chính sau khi lưu có dữ liệu không hợp lệ.',
    );
  }

  return payload;
}
export const educationPlanDocxMaximumFileSizeBytes = 10 * 1024 * 1024;

function validateEducationPlanDocxFile(file: File): void {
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
}

function isEducationPlanDocxImportPreview(value: unknown): value is EducationPlanDocxImportPreview {
  return (
    isRecord(value) &&
    typeof value['fileName'] === 'string' &&
    typeof value['fileSize'] === 'number' &&
    typeof value['previewFingerprint'] === 'string' &&
    /^[0-9a-f]{64}$/.test(value['previewFingerprint']) &&
    isEducationPlanStructuredContent(value['structuredContent']) &&
    typeof value['distributionCount'] === 'number' &&
    Number.isInteger(value['distributionCount']) &&
    value['distributionCount'] >= 0 &&
    typeof value['totalPeriods'] === 'number' &&
    Number.isInteger(value['totalPeriods']) &&
    value['totalPeriods'] >= 0 &&
    typeof value['electiveTopicCount'] === 'number' &&
    Number.isInteger(value['electiveTopicCount']) &&
    value['electiveTopicCount'] >= 0 &&
    typeof value['otherDutyCount'] === 'number' &&
    Number.isInteger(value['otherDutyCount']) &&
    value['otherDutyCount'] >= 0
  );
}

async function submitEducationPlanDocx(
  id: string,
  file: File,
  action: 'preview' | 'confirm',
  previewFingerprint?: string,
): Promise<unknown> {
  validateEducationPlanDocxFile(file);

  const formData = new FormData();
  formData.append('file', file, file.name);
  formData.append('sourceFileNameEncoded', encodeURIComponent(file.name));
  formData.append('action', action);

  if (action === 'confirm' && previewFingerprint !== undefined) {
    formData.append('previewFingerprint', previewFingerprint);
  }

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

  return payload;
}

export async function previewEducationPlanDocx(
  id: string,
  file: File,
): Promise<EducationPlanDocxImportPreview> {
  const payload = await submitEducationPlanDocx(id, file, 'preview');

  if (!isEducationPlanDocxImportPreview(payload)) {
    throw new EducationPlanRequestError(
      502,
      'EDUCATION_PLAN_DOCUMENT_PREVIEW_INVALID_RESPONSE',
      'Dữ liệu xem trước Phụ lục III không hợp lệ.',
    );
  }

  return payload;
}

export async function confirmEducationPlanDocx(
  id: string,
  file: File,
  previewFingerprint: string,
): Promise<EducationPlanDetail> {
  const payload = await submitEducationPlanDocx(id, file, 'confirm', previewFingerprint);

  if (!isEducationPlanDetail(payload)) {
    throw new EducationPlanRequestError(
      502,
      'EDUCATION_PLAN_INVALID_RESPONSE',
      'Kế hoạch giáo dục sau khi nhập Word có dữ liệu không hợp lệ.',
    );
  }

  return payload;
}
function isStringArray(value: unknown): value is readonly string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string');
}

function isDigitalCompetencyGradeBand(value: unknown): value is '6-7' | '8-9' {
  return value === '6-7' || value === '8-9';
}

function isDigitalCompetencyProficiencyLevel(value: unknown): value is 'TC1' | 'TC2' {
  return value === 'TC1' || value === 'TC2';
}

function isDigitalCompetencyIndicatorCandidate(value: unknown): boolean {
  if (!isRecord(value)) {
    return false;
  }

  return (
    typeof value['code'] === 'string' &&
    typeof value['description'] === 'string' &&
    isDigitalCompetencyGradeBand(value['gradeBand']) &&
    isDigitalCompetencyProficiencyLevel(value['proficiencyLevel']) &&
    typeof value['sourceReference'] === 'string'
  );
}

function isDigitalCompetencyComponentCandidate(value: unknown): boolean {
  if (!isRecord(value)) {
    return false;
  }

  const indicators = value['indicators'];

  return (
    typeof value['domainCode'] === 'string' &&
    typeof value['domainName'] === 'string' &&
    typeof value['componentCode'] === 'string' &&
    typeof value['componentName'] === 'string' &&
    typeof value['score'] === 'number' &&
    Number.isFinite(value['score']) &&
    isStringArray(value['matchedKeywords']) &&
    typeof value['subjectPriorityMatched'] === 'boolean' &&
    isStringArray(value['matchedRequiredConditions']) &&
    isStringArray(value['requiredConditions']) &&
    isStringArray(value['exclusionCases']) &&
    isStringArray(value['suggestedEvidence']) &&
    typeof value['representativeExample'] === 'string' &&
    typeof value['sourceReference'] === 'string' &&
    Array.isArray(indicators) &&
    indicators.every(isDigitalCompetencyIndicatorCandidate)
  );
}

function isEducationPlanDigitalCompetencySuggestionResult(
  value: unknown,
): value is EducationPlanDigitalCompetencySuggestionResult {
  if (!isRecord(value)) {
    return false;
  }

  const candidates = value['candidates'];

  return (
    (value['status'] === 'CANDIDATES_FOUND' || value['status'] === 'INSUFFICIENT_BASIS') &&
    value['frameworkVersion'] === '1.0' &&
    isDigitalCompetencyGradeBand(value['gradeBand']) &&
    isDigitalCompetencyProficiencyLevel(value['proficiencyLevel']) &&
    isStringArray(value['mappingRules']) &&
    Array.isArray(candidates) &&
    candidates.every(isDigitalCompetencyComponentCandidate)
  );
}

export async function getEducationPlanDigitalCompetencyCandidates(
  id: string,
): Promise<EducationPlanDigitalCompetencySuggestionResult> {
  const response = await fetch(
    `/api/education-plans/${encodeURIComponent(id)}/digital-competency-candidates`,
    {
      method: 'GET',
      headers: {
        Accept: 'application/json',
      },
      cache: 'no-store',
      credentials: 'same-origin',
    },
  );

  const payload = await readJson(response);

  if (!response.ok) {
    throw createRequestError(response, payload);
  }

  if (!isEducationPlanDigitalCompetencySuggestionResult(payload)) {
    throw new EducationPlanRequestError(
      502,
      'EDUCATION_PLAN_DIGITAL_COMPETENCY_INVALID_RESPONSE',
      'Dữ liệu gợi ý năng lực số nhận được không hợp lệ.',
    );
  }

  return payload;
}

function isEducationPlanPedagogicalSuggestion(
  value: unknown,
): value is EducationPlanPedagogicalSuggestionResult['suggestions'][number] {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return false;
  }

  const candidate = value as Record<string, unknown>;

  return (
    isDigitalCompetencyComponentCandidate(candidate['candidate']) &&
    isEducationPlanPedagogicalReviewTarget(candidate['suggestedTarget']) &&
    typeof candidate['integrationSuggestion'] === 'string' &&
    typeof candidate['learningActivity'] === 'string' &&
    typeof candidate['studentDigitalAction'] === 'string' &&
    typeof candidate['productEvidence'] === 'string' &&
    typeof candidate['assessmentSuggestion'] === 'string' &&
    typeof candidate['rationale'] === 'string'
  );
}

function isEducationPlanPedagogicalSuggestionResult(
  value: unknown,
): value is EducationPlanPedagogicalSuggestionResult {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return false;
  }

  const candidate = value as Record<string, unknown>;
  const suggestions = candidate['suggestions'];

  return (
    (candidate['status'] === 'SUGGESTIONS_GENERATED' ||
      candidate['status'] === 'INSUFFICIENT_BASIS') &&
    candidate['frameworkVersion'] === '1.0' &&
    typeof candidate['gradeBand'] === 'string' &&
    typeof candidate['proficiencyLevel'] === 'string' &&
    isStringArray(candidate['mappingRules']) &&
    Array.isArray(suggestions) &&
    suggestions.every(isEducationPlanPedagogicalSuggestion)
  );
}

export async function generateEducationPlanPedagogicalSuggestions(
  id: string,
): Promise<EducationPlanPedagogicalSuggestionResult> {
  const response = await fetch(
    `/api/education-plans/${encodeURIComponent(id)}/pedagogical-suggestions`,
    {
      method: 'POST',
      headers: {
        Accept: 'application/json',
      },
      cache: 'no-store',
      credentials: 'same-origin',
    },
  );

  const payload = await readJson(response);

  if (!response.ok) {
    throw createRequestError(response, payload);
  }

  if (!isEducationPlanPedagogicalSuggestionResult(payload)) {
    throw new Error('AI pedagogical suggestion response is invalid.');
  }

  return payload;
}
function isEducationPlanPedagogicalReviewDecision(
  value: unknown,
): value is 'PENDING' | 'ACCEPTED' | 'REJECTED' {
  return value === 'PENDING' || value === 'ACCEPTED' || value === 'REJECTED';
}

function isEducationPlanPedagogicalReviewTarget(value: unknown): boolean {
  if (value === null) {
    return true;
  }

  if (!isRecord(value)) {
    return false;
  }

  const keys = Object.keys(value).sort();
  const expectedKeys = ['distributionIndex', 'kind', 'lessonNameSnapshot'].sort();

  return (
    keys.length === expectedKeys.length &&
    keys.every((key, index) => key === expectedKeys[index]) &&
    value['kind'] === 'PL3_DISTRIBUTION' &&
    typeof value['distributionIndex'] === 'number' &&
    Number.isSafeInteger(value['distributionIndex']) &&
    value['distributionIndex'] >= 0 &&
    typeof value['lessonNameSnapshot'] === 'string' &&
    value['lessonNameSnapshot'].trim().length > 0 &&
    value['lessonNameSnapshot'].length <= 500
  );
}

function isEducationPlanPedagogicalSuggestionReview(value: unknown): boolean {
  if (!isRecord(value)) {
    return false;
  }

  return (
    typeof value['id'] === 'string' &&
    isDigitalCompetencyComponentCandidate(value['candidate']) &&
    isEducationPlanPedagogicalReviewTarget(value['suggestedTarget']) &&
    isEducationPlanPedagogicalReviewTarget(value['target']) &&
    typeof value['integrationSuggestion'] === 'string' &&
    typeof value['learningActivity'] === 'string' &&
    typeof value['studentDigitalAction'] === 'string' &&
    typeof value['productEvidence'] === 'string' &&
    typeof value['assessmentSuggestion'] === 'string' &&
    typeof value['rationale'] === 'string' &&
    isEducationPlanPedagogicalReviewDecision(value['decision']) &&
    typeof value['revision'] === 'number' &&
    Number.isInteger(value['revision']) &&
    value['revision'] >= 1 &&
    (typeof value['decidedAt'] === 'string' || value['decidedAt'] === null) &&
    typeof value['createdAt'] === 'string' &&
    typeof value['updatedAt'] === 'string'
  );
}

function isEducationPlanPedagogicalReviewRun(
  value: unknown,
): value is EducationPlanPedagogicalReviewRun {
  if (!isRecord(value)) {
    return false;
  }

  const suggestions = value['suggestions'];

  return (
    typeof value['id'] === 'string' &&
    typeof value['planRevision'] === 'number' &&
    Number.isInteger(value['planRevision']) &&
    value['planRevision'] >= 1 &&
    (value['status'] === 'SUGGESTIONS_GENERATED' || value['status'] === 'INSUFFICIENT_BASIS') &&
    value['frameworkVersion'] === '1.0' &&
    isDigitalCompetencyGradeBand(value['gradeBand']) &&
    isDigitalCompetencyProficiencyLevel(value['proficiencyLevel']) &&
    isStringArray(value['mappingRules']) &&
    typeof value['createdAt'] === 'string' &&
    Array.isArray(suggestions) &&
    suggestions.every(isEducationPlanPedagogicalSuggestionReview)
  );
}

export async function getEducationPlanPedagogicalReview(
  id: string,
): Promise<EducationPlanPedagogicalReviewRun> {
  const response = await fetch(
    `/api/education-plans/${encodeURIComponent(id)}/pedagogical-suggestion-reviews`,
    {
      method: 'GET',
      headers: {
        Accept: 'application/json',
      },
      cache: 'no-store',
      credentials: 'same-origin',
    },
  );

  const payload = await readJson(response);

  if (!response.ok) {
    throw createRequestError(response, payload);
  }

  if (!isEducationPlanPedagogicalReviewRun(payload)) {
    throw new EducationPlanRequestError(
      502,
      'EDUCATION_PLAN_PEDAGOGICAL_REVIEW_INVALID_RESPONSE',
      'Dữ liệu rà soát đề xuất sư phạm nhận được không hợp lệ.',
    );
  }

  return payload;
}

export async function updateEducationPlanPedagogicalReview(
  id: string,
  reviewId: string,
  input: UpdateEducationPlanPedagogicalSuggestionReviewRequest,
): Promise<EducationPlanPedagogicalReviewRun> {
  const response = await fetch(
    `/api/education-plans/${encodeURIComponent(id)}/pedagogical-suggestion-reviews/${encodeURIComponent(reviewId)}`,
    {
      method: 'PATCH',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(input),
      cache: 'no-store',
      credentials: 'same-origin',
    },
  );

  const payload = await readJson(response);

  if (!response.ok) {
    throw createRequestError(response, payload);
  }

  if (!isEducationPlanPedagogicalReviewRun(payload)) {
    throw new EducationPlanRequestError(
      502,
      'EDUCATION_PLAN_PEDAGOGICAL_REVIEW_INVALID_RESPONSE',
      'Dữ liệu rà soát đề xuất sư phạm sau cập nhật không hợp lệ.',
    );
  }

  return payload;
}


function isAiEducationComponentCode(value: unknown): boolean {
  return value === 'NLa' || value === 'NLb' || value === 'NLc' || value === 'NLd';
}

function isAiEducationRequirementReference(value: unknown): boolean {
  return (
    isRecord(value) &&
    value['frameworkVersion'] === '2422/2026' &&
    typeof value['gradeLevel'] === 'number' &&
    [6, 7, 8, 9].includes(value['gradeLevel']) &&
    isAiEducationComponentCode(value['componentCode']) &&
    typeof value['componentName'] === 'string' &&
    typeof value['requirementCode'] === 'string' &&
    typeof value['requirementText'] === 'string' &&
    (value['requirementType'] === 'CORE' || value['requirementType'] === 'EXTENDED') &&
    typeof value['sourceReference'] === 'string' &&
    typeof value['sourcePageFrom'] === 'number' &&
    typeof value['sourcePageTo'] === 'number'
  );
}

function isAiEducationCandidate(value: unknown): boolean {
  if (!isRecord(value) || !isRecord(value['basis'])) {
    return false;
  }

  return (
    value['kind'] === 'AI_EDUCATION' &&
    value['frameworkVersion'] === '2422/2026' &&
    typeof value['requirementId'] === 'string' &&
    typeof value['requirementCode'] === 'string' &&
    typeof value['requirementText'] === 'string' &&
    isAiEducationComponentCode(value['componentCode']) &&
    typeof value['componentName'] === 'string' &&
    typeof value['gradeLevel'] === 'number' &&
    [6, 7, 8, 9].includes(value['gradeLevel']) &&
    typeof value['sourceReference'] === 'string' &&
    typeof value['sourcePageFrom'] === 'number' &&
    typeof value['sourcePageTo'] === 'number' &&
    isStringArray(value['basis']['subjectRequirementRefs']) &&
    isStringArray(value['basis']['contentAnchors']) &&
    isStringArray(value['basis']['activityAnchors']) &&
    isStringArray(value['basis']['ruleIds'])
  );
}

function isAiEducationOpportunity(value: unknown): boolean {
  return (
    isRecord(value) &&
    typeof value['mappingRuleId'] === 'string' &&
    (value['relationType'] === 'DIRECT_APPLICATION' ||
      value['relationType'] === 'CRITICAL_EVALUATION' ||
      value['relationType'] === 'RESPONSIBLE_USE' ||
      value['relationType'] === 'DESIGN_APPLICATION') &&
    (value['priority'] === 'PRIMARY' || value['priority'] === 'SECONDARY') &&
    value['target'] !== null &&
    isEducationPlanPedagogicalReviewTarget(value['target']) &&
    typeof value['subjectRequirementRef'] === 'string' &&
    typeof value['subjectRequirementText'] === 'string' &&
    isAiEducationRequirementReference(value['aiRequirement']) &&
    value['requiresContextConfirmation'] === true &&
    typeof value['activityPattern'] === 'string' &&
    typeof value['evidencePattern'] === 'string'
  );
}

function isEducationPlanAiEducationOpportunityResult(
  value: unknown,
): value is EducationPlanAiEducationOpportunityResult {
  if (!isRecord(value) || value['frameworkVersion'] !== '2422/2026') {
    return false;
  }

  if (
    typeof value['planRevision'] !== 'number' ||
    !Number.isInteger(value['planRevision']) ||
    !Array.isArray(value['opportunities'])
  ) {
    return false;
  }

  if (value['status'] === 'CANDIDATES_FOUND') {
    return value['opportunities'].every(isAiEducationOpportunity);
  }

  if (value['status'] === 'NO_RELEVANT_OPPORTUNITY') {
    return value['opportunities'].length === 0;
  }

  return (
    value['status'] === 'INSUFFICIENT_BASIS' &&
    value['opportunities'].length === 0 &&
    (value['reason'] === 'STRUCTURED_CONTENT_REQUIRED' ||
      value['reason'] === 'CONDITIONS_REQUIRED' ||
      value['reason'] === 'SUBJECT_GRADE_UNSUPPORTED')
  );
}

function isAiEducationSuggestionReview(value: unknown): boolean {
  return (
    isRecord(value) &&
    typeof value['id'] === 'string' &&
    isAiEducationCandidate(value['candidate']) &&
    isEducationPlanPedagogicalReviewTarget(value['target']) &&
    typeof value['integrationSuggestion'] === 'string' &&
    typeof value['learningActivity'] === 'string' &&
    typeof value['studentAction'] === 'string' &&
    typeof value['productEvidence'] === 'string' &&
    typeof value['assessmentSuggestion'] === 'string' &&
    typeof value['rationale'] === 'string' &&
    typeof value['safetyEthicsNote'] === 'string' &&
    isEducationPlanPedagogicalReviewDecision(value['decision']) &&
    typeof value['revision'] === 'number' &&
    Number.isInteger(value['revision']) &&
    value['revision'] >= 1 &&
    (typeof value['decidedAt'] === 'string' || value['decidedAt'] === null) &&
    typeof value['createdAt'] === 'string' &&
    typeof value['updatedAt'] === 'string'
  );
}

function isEducationPlanAiEducationReviewRun(value: unknown): value is EducationPlanAiEducationReviewRun {
  if (!isRecord(value) || !Array.isArray(value['suggestions'])) {
    return false;
  }

  return (
    typeof value['id'] === 'string' &&
    value['integrationKind'] === 'AI_EDUCATION' &&
    typeof value['planRevision'] === 'number' &&
    Number.isInteger(value['planRevision']) &&
    value['planRevision'] >= 1 &&
    value['status'] === 'SUGGESTIONS_GENERATED' &&
    value['frameworkVersion'] === '2422/2026' &&
    isStringArray(value['mappingRules']) &&
    typeof value['createdAt'] === 'string' &&
    value['suggestions'].every(isAiEducationSuggestionReview)
  );
}

export async function getEducationPlanAiEducationOpportunities(
  id: string,
): Promise<EducationPlanAiEducationOpportunityResult> {
  const response = await fetch(
    `/api/education-plans/${encodeURIComponent(id)}/ai-education-opportunities`,
    {
      method: 'GET',
      headers: { Accept: 'application/json' },
      cache: 'no-store',
      credentials: 'same-origin',
    },
  );
  const payload = await readJson(response);
  if (!response.ok) throw createRequestError(response, payload);
  if (!isEducationPlanAiEducationOpportunityResult(payload)) {
    throw new EducationPlanRequestError(
      502,
      'EDUCATION_PLAN_AI_EDUCATION_INVALID_RESPONSE',
      'Dữ liệu cơ hội tích hợp giáo dục AI nhận được không hợp lệ.',
    );
  }
  return payload;
}

export async function generateEducationPlanAiEducationSuggestions(
  id: string,
  input: GenerateEducationPlanAiEducationSuggestionsRequest,
): Promise<EducationPlanAiEducationReviewRun> {
  const response = await fetch(
    `/api/education-plans/${encodeURIComponent(id)}/ai-education-suggestions`,
    {
      method: 'POST',
      headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
      cache: 'no-store',
      credentials: 'same-origin',
    },
  );
  const payload = await readJson(response);
  if (!response.ok) throw createRequestError(response, payload);
  if (!isEducationPlanAiEducationReviewRun(payload)) {
    throw new EducationPlanRequestError(
      502,
      'EDUCATION_PLAN_AI_EDUCATION_INVALID_RESPONSE',
      'Dữ liệu gợi ý giáo dục AI nhận được không hợp lệ.',
    );
  }
  return payload;
}

export async function getEducationPlanAiEducationReview(
  id: string,
): Promise<EducationPlanAiEducationReviewRun> {
  const response = await fetch(
    `/api/education-plans/${encodeURIComponent(id)}/ai-education-suggestion-reviews`,
    {
      method: 'GET',
      headers: { Accept: 'application/json' },
      cache: 'no-store',
      credentials: 'same-origin',
    },
  );
  const payload = await readJson(response);
  if (!response.ok) throw createRequestError(response, payload);
  if (!isEducationPlanAiEducationReviewRun(payload)) {
    throw new EducationPlanRequestError(
      502,
      'EDUCATION_PLAN_AI_EDUCATION_INVALID_RESPONSE',
      'Dữ liệu rà soát giáo dục AI nhận được không hợp lệ.',
    );
  }
  return payload;
}

export async function updateEducationPlanAiEducationReview(
  id: string,
  reviewId: string,
  input: UpdateEducationPlanAiEducationSuggestionReviewRequest,
): Promise<EducationPlanAiEducationReviewRun> {
  const response = await fetch(
    `/api/education-plans/${encodeURIComponent(id)}/ai-education-suggestion-reviews/${encodeURIComponent(reviewId)}`,
    {
      method: 'PATCH',
      headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
      cache: 'no-store',
      credentials: 'same-origin',
    },
  );
  const payload = await readJson(response);
  if (!response.ok) throw createRequestError(response, payload);
  if (!isEducationPlanAiEducationReviewRun(payload)) {
    throw new EducationPlanRequestError(
      502,
      'EDUCATION_PLAN_AI_EDUCATION_INVALID_RESPONSE',
      'Dữ liệu rà soát giáo dục AI sau cập nhật không hợp lệ.',
    );
  }
  return payload;
}

export async function finalizeEducationPlan(id: string): Promise<EducationPlanDetail> {
  const response = await fetch(`/api/education-plans/${encodeURIComponent(id)}/finalize`, {
    method: 'POST',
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
      'EDUCATION_PLAN_FINALIZATION_INVALID_RESPONSE',
      'Kế hoạch giáo dục sau khi chốt có dữ liệu không hợp lệ.',
    );
  }

  return payload;
}
