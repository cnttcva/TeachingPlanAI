import type {
  AddSubjectGroupPlanSourceRequest,
  CreateSubjectGroupPlanRequest,
  ResolveSubjectGroupPlanConflictRequest,
  SubjectGroupPlan,
  SubjectGroupPlanAggregationPreview,
  SubjectGroupPlanConflictResolution,
  SubjectGroupPlanDetail,
  SubjectGroupPlanPl1RequirementSuggestionsSnapshot,
  SubjectGroupPlanSource,
  SubjectGroupPlanStructuredContent,
  SubjectGroupPlanStructuredContentSnapshot,
  SubjectGroupPlanWorkspaceContext,
  SubjectGroupPl3SourceCandidate,
  UpdateSubjectGroupPlanStructuredContentRequest,
} from '@teaching-plan-ai/contracts';

type UnknownRecord = Record<string, unknown>;

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isPlanStatus(value: unknown): value is 'DRAFT' | 'FINALIZED' {
  return value === 'DRAFT' || value === 'FINALIZED';
}

function isSubjectGroupPlan(value: unknown): value is SubjectGroupPlan {
  if (!isRecord(value)) {
    return false;
  }

  return (
    typeof value['id'] === 'string' &&
    typeof value['subjectGroupId'] === 'string' &&
    typeof value['academicYear'] === 'string' &&
    isPlanStatus(value['status']) &&
    typeof value['revision'] === 'number' &&
    typeof value['createdAt'] === 'string' &&
    typeof value['updatedAt'] === 'string' &&
    (typeof value['finalizedAt'] === 'string' || value['finalizedAt'] === null)
  );
}

function isSubjectGroupPlanSource(value: unknown): value is SubjectGroupPlanSource {
  if (!isRecord(value)) {
    return false;
  }

  return (
    typeof value['educationPlanId'] === 'string' &&
    typeof value['sourceRevision'] === 'number' &&
    typeof value['sourceFinalizedAt'] === 'string'
  );
}

function isSubjectGroupPlanDetail(value: unknown): value is SubjectGroupPlanDetail {
  if (!isSubjectGroupPlan(value) || !isRecord(value)) {
    return false;
  }

  const sources = value['sources'];

  return Array.isArray(sources) && sources.every(isSubjectGroupPlanSource);
}

function isSubjectGroup(value: unknown): boolean {
  if (!isRecord(value)) {
    return false;
  }

  return (
    typeof value['id'] === 'string' &&
    typeof value['name'] === 'string' &&
    (value['status'] === 'ACTIVE' || value['status'] === 'ARCHIVED') &&
    typeof value['revision'] === 'number' &&
    typeof value['createdAt'] === 'string' &&
    typeof value['updatedAt'] === 'string'
  );
}

function isWorkspaceContext(value: unknown): value is SubjectGroupPlanWorkspaceContext {
  if (!isRecord(value)) {
    return false;
  }

  return (
    isSubjectGroup(value['subjectGroup']) &&
    typeof value['academicYear'] === 'string' &&
    (value['plan'] === null || isSubjectGroupPlan(value['plan']))
  );
}

function isSourceCandidate(value: unknown): value is SubjectGroupPl3SourceCandidate {
  if (!isRecord(value)) {
    return false;
  }

  return (
    typeof value['educationPlanId'] === 'string' &&
    typeof value['title'] === 'string' &&
    typeof value['academicYear'] === 'string' &&
    typeof value['subjectName'] === 'string' &&
    typeof value['gradeLevel'] === 'number' &&
    typeof value['teacherName'] === 'string' &&
    typeof value['sourceRevision'] === 'number' &&
    typeof value['sourceFinalizedAt'] === 'string'
  );
}

function isResolution(value: unknown): value is SubjectGroupPlanConflictResolution {
  if (!isRecord(value)) {
    return false;
  }

  return (
    typeof value['subjectGroupPlanId'] === 'string' &&
    typeof value['subjectName'] === 'string' &&
    typeof value['gradeLevel'] === 'number' &&
    typeof value['selectedEducationPlanId'] === 'string' &&
    typeof value['selectedSourceRevision'] === 'number' &&
    typeof value['selectedSourceFinalizedAt'] === 'string' &&
    typeof value['resolvedAt'] === 'string' &&
    typeof value['revision'] === 'number'
  );
}

function isProjectionIssue(value: unknown): boolean {
  if (!isRecord(value)) {
    return false;
  }

  if (value['type'] === 'UNRESOLVED_GROUP_CONFLICT') {
    return typeof value['subjectName'] === 'string' && typeof value['gradeLevel'] === 'number';
  }

  if (value['type'] === 'DUPLICATE_PERIODIC_ASSESSMENT') {
    return (
      typeof value['subjectName'] === 'string' &&
      typeof value['gradeLevel'] === 'number' &&
      (value['assessmentType'] === 'MIDTERM_1' ||
        value['assessmentType'] === 'FINAL_1' ||
        value['assessmentType'] === 'MIDTERM_2' ||
        value['assessmentType'] === 'FINAL_2')
    );
  }

  return false;
}

function isNullableNonNegativeInteger(value: unknown): boolean {
  return value === null || (typeof value === 'number' && Number.isSafeInteger(value) && value >= 0);
}

function isStringArray(value: unknown): value is readonly string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string');
}

function isPl1RequirementSuggestionSource(value: unknown): boolean {
  if (!isRecord(value)) {
    return false;
  }

  const pageFrom = value['pageFrom'];
  const pageTo = value['pageTo'];

  return (
    typeof value['title'] === 'string' &&
    typeof value['legalBasis'] === 'string' &&
    typeof value['sourceFile'] === 'string' &&
    typeof pageFrom === 'number' &&
    Number.isSafeInteger(pageFrom) &&
    pageFrom >= 1 &&
    typeof pageTo === 'number' &&
    Number.isSafeInteger(pageTo) &&
    pageTo >= pageFrom
  );
}

function isPl1RequirementTaxonomyContent(value: unknown): boolean {
  if (!isRecord(value)) {
    return false;
  }

  return (
    typeof value['knowledgeCardId'] === 'string' &&
    typeof value['contentName'] === 'string' &&
    isStringArray(value['suggestedRequirements']) &&
    isPl1RequirementSuggestionSource(value['source'])
  );
}

function isPl1RequirementTaxonomyTopic(value: unknown): boolean {
  if (!isRecord(value)) {
    return false;
  }

  const contents = value['contents'];

  return (
    typeof value['topicCode'] === 'string' &&
    typeof value['topicName'] === 'string' &&
    Array.isArray(contents) &&
    contents.every(isPl1RequirementTaxonomyContent)
  );
}

function isPl1RequirementTaxonomyDocument(value: unknown): boolean {
  if (!isRecord(value)) {
    return false;
  }

  const documentIndex = value['documentIndex'];
  const gradeLevel = value['gradeLevel'];
  const topics = value['topics'];

  return (
    typeof documentIndex === 'number' &&
    Number.isSafeInteger(documentIndex) &&
    documentIndex >= 0 &&
    typeof value['subjectName'] === 'string' &&
    typeof gradeLevel === 'number' &&
    Number.isSafeInteger(gradeLevel) &&
    gradeLevel >= 1 &&
    gradeLevel <= 12 &&
    Array.isArray(topics) &&
    topics.every(isPl1RequirementTaxonomyTopic)
  );
}

function isPl1DistributionRequirementSuggestion(value: unknown): boolean {
  if (!isRecord(value)) {
    return false;
  }

  const distributionIndex = value['distributionIndex'];
  const lessonName = value['lessonName'];
  const status = value['status'];

  if (
    typeof distributionIndex !== 'number' ||
    !Number.isSafeInteger(distributionIndex) ||
    distributionIndex < 0 ||
    typeof lessonName !== 'string'
  ) {
    return false;
  }

  if (status === 'NO_MATCH') {
    return true;
  }

  if (status !== 'MATCHED') {
    return false;
  }

  const matchedBy = value['matchedBy'];

  return (
    typeof value['knowledgeCardId'] === 'string' &&
    (matchedBy === 'CONTENT_NAME' || matchedBy === 'ALIAS') &&
    typeof value['matchedText'] === 'string' &&
    typeof value['topicCode'] === 'string' &&
    typeof value['topicName'] === 'string' &&
    typeof value['contentName'] === 'string' &&
    isStringArray(value['suggestedRequirements']) &&
    isPl1RequirementSuggestionSource(value['source'])
  );
}

function isPl1DocumentRequirementSuggestions(value: unknown): boolean {
  if (!isRecord(value)) {
    return false;
  }

  const documentIndex = value['documentIndex'];
  const gradeLevel = value['gradeLevel'];
  const distribution = value['distribution'];

  return (
    typeof documentIndex === 'number' &&
    Number.isSafeInteger(documentIndex) &&
    documentIndex >= 0 &&
    typeof value['subjectName'] === 'string' &&
    typeof gradeLevel === 'number' &&
    Number.isSafeInteger(gradeLevel) &&
    gradeLevel >= 1 &&
    gradeLevel <= 12 &&
    Array.isArray(distribution) &&
    distribution.every(isPl1DistributionRequirementSuggestion)
  );
}

function isSubjectGroupPlanPl1RequirementSuggestionsSnapshot(
  value: unknown,
): value is SubjectGroupPlanPl1RequirementSuggestionsSnapshot {
  if (!isRecord(value)) {
    return false;
  }

  const planRevision = value['planRevision'];
  const documents = value['documents'];
  const taxonomyDocuments = value['taxonomyDocuments'];

  return (
    typeof value['subjectGroupPlanId'] === 'string' &&
    typeof planRevision === 'number' &&
    Number.isSafeInteger(planRevision) &&
    planRevision >= 1 &&
    isPlanStatus(value['planStatus']) &&
    Array.isArray(documents) &&
    documents.every(isPl1DocumentRequirementSuggestions) &&
    Array.isArray(taxonomyDocuments) &&
    taxonomyDocuments.every(isPl1RequirementTaxonomyDocument)
  );
}

function isPl1ProfessionalStandard(value: unknown): boolean {
  if (!isRecord(value)) {
    return false;
  }

  return (
    isNullableNonNegativeInteger(value['good']) &&
    isNullableNonNegativeInteger(value['fair']) &&
    isNullableNonNegativeInteger(value['satisfactory']) &&
    isNullableNonNegativeInteger(value['unsatisfactory'])
  );
}

function isPl1TeachingStaff(value: unknown): boolean {
  if (!isRecord(value)) {
    return false;
  }

  return (
    isNullableNonNegativeInteger(value['teacherCount']) &&
    isNullableNonNegativeInteger(value['collegeCount']) &&
    isNullableNonNegativeInteger(value['universityCount']) &&
    isNullableNonNegativeInteger(value['postgraduateCount']) &&
    isPl1ProfessionalStandard(value['professionalStandard'])
  );
}

function isPl1EquipmentItem(value: unknown): boolean {
  if (!isRecord(value)) {
    return false;
  }

  return (
    typeof value['name'] === 'string' &&
    isNullableNonNegativeInteger(value['quantity']) &&
    typeof value['experimentPracticeLessons'] === 'string' &&
    typeof value['notes'] === 'string'
  );
}

function isPl1FacilityItem(value: unknown): boolean {
  if (!isRecord(value)) {
    return false;
  }

  return (
    typeof value['name'] === 'string' &&
    isNullableNonNegativeInteger(value['quantity']) &&
    typeof value['usageScope'] === 'string' &&
    typeof value['notes'] === 'string'
  );
}

function isPl1Situation(value: unknown): boolean {
  if (!isRecord(value)) {
    return false;
  }

  const equipment = value['equipment'];
  const facilities = value['facilities'];

  return (
    isNullableNonNegativeInteger(value['classCount']) &&
    isNullableNonNegativeInteger(value['studentCount']) &&
    isNullableNonNegativeInteger(value['electiveStudentCount']) &&
    isPl1TeachingStaff(value['teachingStaff']) &&
    Array.isArray(equipment) &&
    equipment.every(isPl1EquipmentItem) &&
    Array.isArray(facilities) &&
    facilities.every(isPl1FacilityItem)
  );
}

function isPl1Periods(value: unknown): boolean {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 1 && value <= 999;
}

function isPl1DistributionItem(value: unknown): boolean {
  if (!isRecord(value)) {
    return false;
  }

  return (
    typeof value['lessonName'] === 'string' &&
    isPl1Periods(value['periods']) &&
    isStringArray(value['requirements'])
  );
}

function isPl1ElectiveTopicItem(value: unknown): boolean {
  if (!isRecord(value)) {
    return false;
  }

  return (
    typeof value['topicName'] === 'string' &&
    isPl1Periods(value['periods']) &&
    isStringArray(value['requirements'])
  );
}

function isPl1PeriodicAssessmentType(value: unknown): boolean {
  return (
    value === 'MIDTERM_1' || value === 'FINAL_1' || value === 'MIDTERM_2' || value === 'FINAL_2'
  );
}

function isPl1PeriodicAssessmentItem(value: unknown): boolean {
  if (!isRecord(value)) {
    return false;
  }

  return (
    isPl1PeriodicAssessmentType(value['type']) &&
    typeof value['duration'] === 'string' &&
    typeof value['timing'] === 'string' &&
    isStringArray(value['requirements']) &&
    typeof value['format'] === 'string'
  );
}

function isPl1Document(value: unknown): boolean {
  if (!isRecord(value)) {
    return false;
  }

  const distribution = value['distribution'];
  const electiveTopics = value['electiveTopics'];
  const periodicAssessments = value['periodicAssessments'];

  return (
    typeof value['subjectName'] === 'string' &&
    typeof value['gradeLevel'] === 'number' &&
    Number.isSafeInteger(value['gradeLevel']) &&
    value['gradeLevel'] >= 1 &&
    value['gradeLevel'] <= 12 &&
    isPl1Situation(value['situation']) &&
    Array.isArray(distribution) &&
    distribution.every(isPl1DistributionItem) &&
    Array.isArray(electiveTopics) &&
    electiveTopics.every(isPl1ElectiveTopicItem) &&
    Array.isArray(periodicAssessments) &&
    periodicAssessments.every(isPl1PeriodicAssessmentItem) &&
    isStringArray(value['otherContents'])
  );
}

function isPl1StructuredContent(value: unknown): value is SubjectGroupPlanStructuredContent {
  if (!isRecord(value)) {
    return false;
  }

  const documents = value['documents'];

  return (
    value['schemaVersion'] === 'PL1/v1' &&
    Array.isArray(documents) &&
    documents.every(isPl1Document)
  );
}

function isSubjectGroupPlanStructuredContentSnapshot(
  value: unknown,
): value is SubjectGroupPlanStructuredContentSnapshot {
  if (!isRecord(value)) {
    return false;
  }

  return (
    typeof value['subjectGroupPlanId'] === 'string' &&
    typeof value['planRevision'] === 'number' &&
    Number.isSafeInteger(value['planRevision']) &&
    value['planRevision'] >= 1 &&
    isPlanStatus(value['planStatus']) &&
    (value['structuredContent'] === null || isPl1StructuredContent(value['structuredContent']))
  );
}

function isPl1Projection(value: unknown): boolean {
  if (!isRecord(value)) {
    return false;
  }

  const issues = value['issues'];
  const structuredContent = value['structuredContent'];

  return (
    Array.isArray(issues) &&
    issues.every(isProjectionIssue) &&
    (structuredContent === null || isPl1StructuredContent(structuredContent))
  );
}

function isAggregationSource(value: unknown): boolean {
  if (!isRecord(value)) {
    return false;
  }

  return (
    typeof value['educationPlanId'] === 'string' &&
    typeof value['title'] === 'string' &&
    typeof value['subjectName'] === 'string' &&
    typeof value['gradeLevel'] === 'number' &&
    typeof value['sourceRevision'] === 'number' &&
    typeof value['sourceFinalizedAt'] === 'string' &&
    isRecord(value['structuredContent'])
  );
}

function isAggregationPreview(value: unknown): value is SubjectGroupPlanAggregationPreview {
  if (!isRecord(value)) {
    return false;
  }

  const groups = value['groups'];

  if (
    typeof value['subjectGroupPlanId'] !== 'string' ||
    typeof value['academicYear'] !== 'string' ||
    !isPlanStatus(value['planStatus']) ||
    (value['status'] !== 'EMPTY' &&
      value['status'] !== 'READY' &&
      value['status'] !== 'CONFLICT') ||
    !Array.isArray(groups) ||
    !isPl1Projection(value['projection'])
  ) {
    return false;
  }

  return groups.every((group) => {
    if (!isRecord(group)) {
      return false;
    }

    const sources = group['sources'];
    const canonicalContent = group['canonicalContent'];
    const resolution = group['resolution'];

    return (
      typeof group['subjectName'] === 'string' &&
      typeof group['gradeLevel'] === 'number' &&
      (group['status'] === 'SINGLE' ||
        group['status'] === 'IDENTICAL' ||
        group['status'] === 'CONFLICT') &&
      Array.isArray(sources) &&
      sources.every(isAggregationSource) &&
      (canonicalContent === null || isRecord(canonicalContent)) &&
      (resolution === undefined || isResolution(resolution))
    );
  });
}

async function readJson(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

export class SubjectGroupPlanRequestError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);

    this.name = 'SubjectGroupPlanRequestError';
    this.status = status;
    this.code = code;
  }
}

function createRequestError(response: Response, payload: unknown): SubjectGroupPlanRequestError {
  let code = `SUBJECT_GROUP_PLAN_HTTP_${response.status}`;
  let message = 'Không thể xử lý Phụ lục I.';

  if (isRecord(payload)) {
    if (typeof payload['code'] === 'string') {
      code = payload['code'];
    }

    if (typeof payload['message'] === 'string') {
      message = payload['message'];
    }
  }

  return new SubjectGroupPlanRequestError(response.status, code, message);
}

async function requestJson(path: string, init: RequestInit): Promise<unknown> {
  const response = await fetch(path, {
    ...init,
    cache: 'no-store',
    credentials: 'same-origin',
  });

  const payload = await readJson(response);

  if (!response.ok) {
    throw createRequestError(response, payload);
  }

  return payload;
}

export async function getSubjectGroupPlanWorkspaceContext(
  academicYear: string,
): Promise<SubjectGroupPlanWorkspaceContext> {
  const payload = await requestJson(
    `/api/subject-group-plans/workspace-context?academicYear=${encodeURIComponent(academicYear)}`,
    {
      method: 'GET',
      headers: {
        Accept: 'application/json',
      },
    },
  );

  if (!isWorkspaceContext(payload)) {
    throw new SubjectGroupPlanRequestError(
      502,
      'SUBJECT_GROUP_PLAN_WORKSPACE_CONTEXT_INVALID_RESPONSE',
      'Dữ liệu tổ chuyên môn nhận được không hợp lệ.',
    );
  }

  return payload;
}

export async function listSubjectGroupPlanSourceCandidates(
  subjectGroupId: string,
  academicYear: string,
): Promise<readonly SubjectGroupPl3SourceCandidate[]> {
  const payload = await requestJson(
    `/api/subject-group-plans/source-candidates?subjectGroupId=${encodeURIComponent(
      subjectGroupId,
    )}&academicYear=${encodeURIComponent(academicYear)}`,
    {
      method: 'GET',
      headers: {
        Accept: 'application/json',
      },
    },
  );

  if (!Array.isArray(payload) || !payload.every(isSourceCandidate)) {
    throw new SubjectGroupPlanRequestError(
      502,
      'SUBJECT_GROUP_PLAN_SOURCE_INVALID_RESPONSE',
      'Danh sách Phụ lục III nguồn nhận được không hợp lệ.',
    );
  }

  return payload;
}

export async function createSubjectGroupPlan(
  input: CreateSubjectGroupPlanRequest,
): Promise<SubjectGroupPlan> {
  const payload = await requestJson('/api/subject-group-plans', {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(input),
  });

  if (!isSubjectGroupPlan(payload)) {
    throw new SubjectGroupPlanRequestError(
      502,
      'SUBJECT_GROUP_PLAN_INVALID_RESPONSE',
      'Phụ lục I vừa tạo có dữ liệu không hợp lệ.',
    );
  }

  return payload;
}

export async function getSubjectGroupPlanDetail(id: string): Promise<SubjectGroupPlanDetail> {
  const payload = await requestJson(`/api/subject-group-plans/${encodeURIComponent(id)}/detail`, {
    method: 'GET',
    headers: {
      Accept: 'application/json',
    },
  });

  if (!isSubjectGroupPlanDetail(payload)) {
    throw new SubjectGroupPlanRequestError(
      502,
      'SUBJECT_GROUP_PLAN_DETAIL_INVALID_RESPONSE',
      'Chi tiết Phụ lục I nhận được không hợp lệ.',
    );
  }

  return payload;
}

export async function addSubjectGroupPlanSource(
  id: string,
  input: AddSubjectGroupPlanSourceRequest,
): Promise<SubjectGroupPlanSource> {
  const payload = await requestJson(`/api/subject-group-plans/${encodeURIComponent(id)}/sources`, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(input),
  });

  if (!isSubjectGroupPlanSource(payload)) {
    throw new SubjectGroupPlanRequestError(
      502,
      'SUBJECT_GROUP_PLAN_SOURCE_INVALID_RESPONSE',
      'Nguồn Phụ lục III sau khi chọn có dữ liệu không hợp lệ.',
    );
  }

  return payload;
}

export async function getSubjectGroupPlanStructuredContent(
  id: string,
): Promise<SubjectGroupPlanStructuredContentSnapshot> {
  const payload = await requestJson(
    `/api/subject-group-plans/${encodeURIComponent(id)}/structured-content`,
    {
      method: 'GET',
      headers: {
        Accept: 'application/json',
      },
    },
  );

  if (!isSubjectGroupPlanStructuredContentSnapshot(payload)) {
    throw new SubjectGroupPlanRequestError(
      502,
      'SUBJECT_GROUP_PLAN_STRUCTURED_CONTENT_INVALID_RESPONSE',
      'Dữ liệu cấu trúc Phụ lục I nhận được không hợp lệ.',
    );
  }

  return payload;
}

export async function getSubjectGroupPlanPl1RequirementSuggestions(
  id: string,
  input: SubjectGroupPlanStructuredContent,
): Promise<SubjectGroupPlanPl1RequirementSuggestionsSnapshot> {
  const payload = await requestJson(
    `/api/subject-group-plans/${encodeURIComponent(id)}/pl1-requirement-suggestions`,
    {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(input),
    },
  );

  if (!isSubjectGroupPlanPl1RequirementSuggestionsSnapshot(payload)) {
    throw new SubjectGroupPlanRequestError(
      502,
      'SUBJECT_GROUP_PLAN_PL1_REQUIREMENT_SUGGESTIONS_INVALID_RESPONSE',
      'Dữ liệu gợi ý Yêu cầu cần đạt của Phụ lục I nhận được không hợp lệ.',
    );
  }

  return payload;
}
export async function updateSubjectGroupPlanStructuredContent(
  id: string,
  input: UpdateSubjectGroupPlanStructuredContentRequest,
): Promise<SubjectGroupPlanStructuredContentSnapshot> {
  const payload = await requestJson(
    `/api/subject-group-plans/${encodeURIComponent(id)}/structured-content`,
    {
      method: 'PATCH',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(input),
    },
  );

  if (!isSubjectGroupPlanStructuredContentSnapshot(payload)) {
    throw new SubjectGroupPlanRequestError(
      502,
      'SUBJECT_GROUP_PLAN_STRUCTURED_CONTENT_INVALID_RESPONSE',
      'Dữ liệu cấu trúc Phụ lục I sau khi lưu không hợp lệ.',
    );
  }

  return payload;
}
export async function getSubjectGroupPlanAggregation(
  id: string,
): Promise<SubjectGroupPlanAggregationPreview> {
  const payload = await requestJson(
    `/api/subject-group-plans/${encodeURIComponent(id)}/aggregation`,
    {
      method: 'GET',
      headers: {
        Accept: 'application/json',
      },
    },
  );

  if (!isAggregationPreview(payload)) {
    throw new SubjectGroupPlanRequestError(
      502,
      'SUBJECT_GROUP_PLAN_AGGREGATION_INVALID_RESPONSE',
      'Dữ liệu tổng hợp Phụ lục I nhận được không hợp lệ.',
    );
  }

  return payload;
}

export async function resolveSubjectGroupPlanConflict(
  id: string,
  input: ResolveSubjectGroupPlanConflictRequest,
): Promise<SubjectGroupPlanConflictResolution> {
  const payload = await requestJson(
    `/api/subject-group-plans/${encodeURIComponent(id)}/resolutions`,
    {
      method: 'PUT',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(input),
    },
  );

  if (!isResolution(payload)) {
    throw new SubjectGroupPlanRequestError(
      502,
      'SUBJECT_GROUP_PLAN_RESOLUTION_INVALID_RESPONSE',
      'Kết quả xử lý xung đột Phụ lục I không hợp lệ.',
    );
  }

  return payload;
}
export async function finalizeSubjectGroupPlan(id: string): Promise<SubjectGroupPlan> {
  const payload = await requestJson(
    `/api/subject-group-plans/${encodeURIComponent(id)}/finalize`,
    {
      method: 'POST',
      headers: {
        Accept: 'application/json',
      },
    },
  );

  if (!isSubjectGroupPlan(payload)) {
    throw new SubjectGroupPlanRequestError(
      502,
      'SUBJECT_GROUP_PLAN_FINALIZATION_INVALID_RESPONSE',
      'Phụ lục I sau khi chốt có dữ liệu không hợp lệ.',
    );
  }

  return payload;
}
