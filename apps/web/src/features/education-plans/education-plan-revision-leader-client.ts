import type {
  DecideEducationPlanRevisionRequestRequest,
  EducationPlan,
  EducationPlanRevisionDecisionResult,
  EducationPlanRevisionPendingItem,
  EducationPlanRevisionRequest,
} from '@teaching-plan-ai/contracts';

type UnknownRecord = Record<string, unknown>;

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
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
    (value['status'] === 'DRAFT' || value['status'] === 'FINALIZED') &&
    (typeof value['previousPlanId'] === 'string' || value['previousPlanId'] === null) &&
    typeof value['planVersion'] === 'number' &&
    Number.isInteger(value['planVersion']) &&
    value['planVersion'] >= 1 &&
    typeof value['revision'] === 'number' &&
    Number.isInteger(value['revision']) &&
    value['revision'] >= 1 &&
    typeof value['createdAt'] === 'string' &&
    typeof value['updatedAt'] === 'string' &&
    (typeof value['finalizedAt'] === 'string' || value['finalizedAt'] === null)
  );
}

function isPendingItem(value: unknown): value is EducationPlanRevisionPendingItem {
  if (!isRecord(value) || !isEducationPlanRevisionRequest(value['request'])) {
    return false;
  }

  const sourcePlan = value['sourcePlan'];
  const requester = value['requester'];
  const subjectGroup = value['subjectGroup'];

  return (
    value['request'].status === 'PENDING' &&
    isRecord(sourcePlan) &&
    typeof sourcePlan['id'] === 'string' &&
    typeof sourcePlan['title'] === 'string' &&
    typeof sourcePlan['academicYear'] === 'string' &&
    typeof sourcePlan['subjectName'] === 'string' &&
    typeof sourcePlan['gradeLevel'] === 'number' &&
    typeof sourcePlan['planVersion'] === 'number' &&
    Number.isInteger(sourcePlan['planVersion']) &&
    sourcePlan['planVersion'] >= 1 &&
    typeof sourcePlan['finalizedAt'] === 'string' &&
    isRecord(requester) &&
    typeof requester['membershipId'] === 'string' &&
    typeof requester['displayName'] === 'string' &&
    isRecord(subjectGroup) &&
    typeof subjectGroup['id'] === 'string' &&
    typeof subjectGroup['name'] === 'string'
  );
}

function isDecisionResult(value: unknown): value is EducationPlanRevisionDecisionResult {
  return (
    isRecord(value) &&
    isEducationPlanRevisionRequest(value['request']) &&
    (value['replacementPlan'] === null || isEducationPlan(value['replacementPlan']))
  );
}

async function readJson(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

export class EducationPlanRevisionLeaderRequestError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = 'EducationPlanRevisionLeaderRequestError';
    this.status = status;
    this.code = code;
  }
}

function createRequestError(
  response: Response,
  payload: unknown,
): EducationPlanRevisionLeaderRequestError {
  if (
    isRecord(payload) &&
    typeof payload['code'] === 'string' &&
    typeof payload['message'] === 'string'
  ) {
    return new EducationPlanRevisionLeaderRequestError(
      response.status,
      payload['code'],
      payload['message'],
    );
  }

  return new EducationPlanRevisionLeaderRequestError(
    response.status,
    `EDUCATION_PLAN_REVISION_HTTP_${response.status}`,
    'Không thể xử lý yêu cầu điều chỉnh Kế hoạch giáo dục.',
  );
}

export async function listPendingEducationPlanRevisionRequests(): Promise<
  readonly EducationPlanRevisionPendingItem[]
> {
  const response = await fetch('/api/education-plan-revision-requests/pending', {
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

  if (!Array.isArray(payload) || !payload.every(isPendingItem)) {
    throw new EducationPlanRevisionLeaderRequestError(
      502,
      'EDUCATION_PLAN_REVISION_INVALID_RESPONSE',
      'Danh sách yêu cầu điều chỉnh nhận được không hợp lệ.',
    );
  }

  return payload;
}

export async function decideEducationPlanRevisionRequest(
  requestId: string,
  input: DecideEducationPlanRevisionRequestRequest,
): Promise<EducationPlanRevisionDecisionResult> {
  const response = await fetch(
    `/api/education-plan-revision-requests/${encodeURIComponent(requestId)}/decision`,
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

  if (!isDecisionResult(payload)) {
    throw new EducationPlanRevisionLeaderRequestError(
      502,
      'EDUCATION_PLAN_REVISION_INVALID_RESPONSE',
      'Kết quả xem xét yêu cầu điều chỉnh nhận được không hợp lệ.',
    );
  }

  return payload;
}
