import type {
  EducationPlanRevisionDecisionResult,
  EducationPlanRevisionPendingItem,
  EducationPlanRevisionRequest,
} from '@teaching-plan-ai/contracts';

import type { AuthenticatedPrincipal } from '../../authentication/application/authenticated-principal';
import type { CurrentContextIdentity } from '../../current-context/application/current-context.repository-port';
import {
  CurrentContextNotFoundError,
  CurrentContextRoleForbiddenError,
} from '../../current-context/application/current-context.service';
import type { CurrentContextService } from '../../current-context/application/current-context.service';
import type { EducationPlanRevisionRepository } from './education-plan-revision.repository-port';

type UnknownRecord = Record<string, unknown>;

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const revisionTextMaximumLength = 4_000;

export type EducationPlanRevisionConflictReason =
  | 'SOURCE_NOT_ELIGIBLE'
  | 'SOURCE_SUPERSEDED'
  | 'ALREADY_PENDING'
  | 'REQUEST_NOT_PENDING'
  | 'SOURCE_SNAPSHOT_MISMATCH';

export class EducationPlanRevisionValidationError extends Error {
  constructor() {
    super('Education Plan revision request is invalid.');
    this.name = 'EducationPlanRevisionValidationError';
  }
}

export class EducationPlanRevisionForbiddenError extends Error {
  constructor() {
    super('Authenticated principal cannot manage this Education Plan revision request.');
    this.name = 'EducationPlanRevisionForbiddenError';
  }
}

export class EducationPlanRevisionNotFoundError extends Error {
  constructor() {
    super('Education Plan revision request or source plan was not found.');
    this.name = 'EducationPlanRevisionNotFoundError';
  }
}

export class EducationPlanRevisionConflictError extends Error {
  constructor(readonly reason: EducationPlanRevisionConflictReason) {
    super(`Education Plan revision conflict: ${reason}.`);
    this.name = 'EducationPlanRevisionConflictError';
  }
}

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function validateUuid(value: string): string {
  if (!uuidPattern.test(value)) {
    throw new EducationPlanRevisionValidationError();
  }

  return value;
}

function parseCreateRequest(value: unknown): { readonly reason: string } {
  if (!isRecord(value)) {
    throw new EducationPlanRevisionValidationError();
  }

  const keys = Object.keys(value);

  if (keys.length !== 1 || keys[0] !== 'reason') {
    throw new EducationPlanRevisionValidationError();
  }

  const reason = value['reason'];

  if (typeof reason !== 'string') {
    throw new EducationPlanRevisionValidationError();
  }

  const normalized = reason.trim();

  if (normalized.length < 1 || normalized.length > revisionTextMaximumLength) {
    throw new EducationPlanRevisionValidationError();
  }

  return {
    reason: normalized,
  };
}

type ParsedEducationPlanRevisionDecisionRequest =
  | {
      readonly action: 'APPROVE';
      readonly decisionNote: string | undefined;
    }
  | {
      readonly action: 'REJECT';
      readonly decisionNote: string;
    };

function parseDecisionRequest(value: unknown): ParsedEducationPlanRevisionDecisionRequest {
  if (!isRecord(value)) {
    throw new EducationPlanRevisionValidationError();
  }

  const keys = Object.keys(value);

  if (
    keys.some((key) => key !== 'action' && key !== 'decisionNote') ||
    !keys.includes('action')
  ) {
    throw new EducationPlanRevisionValidationError();
  }

  const action = value['action'];

  if (action !== 'APPROVE' && action !== 'REJECT') {
    throw new EducationPlanRevisionValidationError();
  }

  const rawDecisionNote = value['decisionNote'];
  let decisionNote: string | undefined;

  if (rawDecisionNote !== undefined) {
    if (typeof rawDecisionNote !== 'string') {
      throw new EducationPlanRevisionValidationError();
    }

    const normalized = rawDecisionNote.trim();

    if (normalized.length > revisionTextMaximumLength) {
      throw new EducationPlanRevisionValidationError();
    }

    decisionNote = normalized.length === 0 ? undefined : normalized;
  }

  if (action === 'REJECT') {
    if (decisionNote === undefined) {
      throw new EducationPlanRevisionValidationError();
    }

    return {
      action: 'REJECT',
      decisionNote,
    };
  }

  return {
    action: 'APPROVE',
    decisionNote,
  };
}

function toCurrentContextIdentity(principal: AuthenticatedPrincipal): CurrentContextIdentity {
  return {
    schoolUnitMembershipId: principal.schoolUnitMembershipId,
    userId: principal.userId,
    schoolUnitId: principal.schoolUnitId,
  };
}

export class EducationPlanRevisionService {
  constructor(
    private readonly repository: EducationPlanRevisionRepository,
    private readonly currentContextService: CurrentContextService,
    private readonly now: () => Date = () => new Date(),
  ) {}

  private async requireSubjectGroupLeader(principal: AuthenticatedPrincipal): Promise<void> {
    try {
      await this.currentContextService.requireAnyActiveRoleForIdentity(
        toCurrentContextIdentity(principal),
        ['SUBJECT_GROUP_LEADER'],
      );
    } catch (error: unknown) {
      if (
        error instanceof CurrentContextRoleForbiddenError ||
        error instanceof CurrentContextNotFoundError
      ) {
        throw new EducationPlanRevisionForbiddenError();
      }

      throw error;
    }
  }

  async createRequest(
    principal: AuthenticatedPrincipal,
    sourceEducationPlanId: string,
    request: unknown,
  ): Promise<EducationPlanRevisionRequest> {
    const validatedPlanId = validateUuid(sourceEducationPlanId);
    const input = parseCreateRequest(request);

    const result = await this.repository.createRequest({
      schoolUnitId: principal.schoolUnitId,
      requesterMembershipId: principal.schoolUnitMembershipId,
      sourceEducationPlanId: validatedPlanId,
      reason: input.reason,
      createdAt: this.now(),
    });

    switch (result.status) {
      case 'CREATED':
        return result.request;

      case 'SOURCE_NOT_ELIGIBLE':
        throw new EducationPlanRevisionNotFoundError();

      case 'SOURCE_SUPERSEDED':
        throw new EducationPlanRevisionConflictError('SOURCE_SUPERSEDED');

      case 'ALREADY_PENDING':
        throw new EducationPlanRevisionConflictError('ALREADY_PENDING');
    }
  }

  async listOwnRequests(
    principal: AuthenticatedPrincipal,
    sourceEducationPlanId: string,
  ): Promise<readonly EducationPlanRevisionRequest[]> {
    const requests = await this.repository.listOwnRequests({
      schoolUnitId: principal.schoolUnitId,
      requesterMembershipId: principal.schoolUnitMembershipId,
      sourceEducationPlanId: validateUuid(sourceEducationPlanId),
    });

    if (requests === null) {
      throw new EducationPlanRevisionNotFoundError();
    }

    return requests;
  }

  async listPendingRequests(
    principal: AuthenticatedPrincipal,
  ): Promise<readonly EducationPlanRevisionPendingItem[]> {
    await this.requireSubjectGroupLeader(principal);

    const requests = await this.repository.listPendingRequests({
      schoolUnitId: principal.schoolUnitId,
      actorMembershipId: principal.schoolUnitMembershipId,
    });

    if (requests === null) {
      throw new EducationPlanRevisionForbiddenError();
    }

    return requests;
  }

  async decide(
    principal: AuthenticatedPrincipal,
    requestId: string,
    request: unknown,
  ): Promise<EducationPlanRevisionDecisionResult> {
    const validatedRequestId = validateUuid(requestId);
    const input = parseDecisionRequest(request);

    await this.requireSubjectGroupLeader(principal);

    const record = {
      schoolUnitId: principal.schoolUnitId,
      reviewerMembershipId: principal.schoolUnitMembershipId,
      requestId: validatedRequestId,
      decisionNote: input.decisionNote ?? null,
      decidedAt: this.now(),
    };

    const result =
      input.action === 'APPROVE'
        ? await this.repository.approve(record)
        : await this.repository.reject(record);

    switch (result.status) {
      case 'APPROVED':
      case 'REJECTED':
        return result.result;

      case 'REQUEST_NOT_FOUND':
        throw new EducationPlanRevisionNotFoundError();

      case 'FORBIDDEN':
        throw new EducationPlanRevisionForbiddenError();

      case 'REQUEST_NOT_PENDING':
        throw new EducationPlanRevisionConflictError('REQUEST_NOT_PENDING');

      case 'SOURCE_NOT_ELIGIBLE':
        throw new EducationPlanRevisionConflictError('SOURCE_NOT_ELIGIBLE');

      case 'SOURCE_SNAPSHOT_MISMATCH':
        throw new EducationPlanRevisionConflictError('SOURCE_SNAPSHOT_MISMATCH');

      case 'SOURCE_SUPERSEDED':
        throw new EducationPlanRevisionConflictError('SOURCE_SUPERSEDED');
    }
  }
}
