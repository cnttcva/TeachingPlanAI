import type {
  EducationPlanDetail,
  EducationPlanPedagogicalReviewRun,
  EducationPlanPedagogicalReviewTarget,
  EducationPlanPedagogicalSuggestionResult,
  UpdateEducationPlanPedagogicalSuggestionReviewRequest,
} from '@teaching-plan-ai/contracts';
import { Injectable } from '@nestjs/common';

import type { AuthenticatedPrincipal } from '../../authentication/application/authenticated-principal';
import {
  EducationPlanDigitalCompetencyInputIncompleteError,
  EducationPlanDigitalCompetencyNotFoundError,
} from '../../digital-competency-suggestions/application/education-plan-digital-competency.service';
import type {
  EducationPlanPedagogicalReviewGenerationContext,
  EducationPlanPedagogicalReviewRepository,
  EducationPlanPedagogicalReviewScope,
} from './pedagogical-review.repository-port';
// eslint-disable-next-line @typescript-eslint/consistent-type-imports -- NestJS dependency injection requires the runtime class.
import { DrizzlePedagogicalReviewRepository } from '../infrastructure/drizzle-pedagogical-review.repository';

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const pedagogicalFieldMaximumLength = 4_000;

type UnknownRecord = Record<string, unknown>;

export class EducationPlanPedagogicalReviewNotFoundError extends Error {
  constructor() {
    super('Pedagogical review was not found.');
    this.name = 'EducationPlanPedagogicalReviewNotFoundError';
  }
}

export class EducationPlanPedagogicalReviewValidationError extends Error {
  constructor() {
    super('Pedagogical review request is invalid.');
    this.name = 'EducationPlanPedagogicalReviewValidationError';
  }
}

export class EducationPlanPedagogicalReviewPlanFinalizedError extends Error {
  constructor() {
    super('Education Plan is already finalized.');
    this.name = 'EducationPlanPedagogicalReviewPlanFinalizedError';
  }
}

export class EducationPlanPedagogicalReviewStaleError extends Error {
  constructor() {
    super('Pedagogical review no longer matches the current Education Plan revision.');
    this.name = 'EducationPlanPedagogicalReviewStaleError';
  }
}

export class EducationPlanPedagogicalReviewTargetInvalidError extends Error {
  constructor() {
    super('Pedagogical review target does not match the current structured PL III content.');
    this.name = 'EducationPlanPedagogicalReviewTargetInvalidError';
  }
}

export class EducationPlanPedagogicalReviewAssignmentConflictError extends Error {
  constructor() {
    super('An active Digital Competency assignment already exists for this lesson and component.');
    this.name = 'EducationPlanPedagogicalReviewAssignmentConflictError';
  }
}

export class EducationPlanFinalizationReviewRequiredError extends Error {
  constructor() {
    super('A current pedagogical review run is required before finalization.');
    this.name = 'EducationPlanFinalizationReviewRequiredError';
  }
}

export class EducationPlanFinalizationPendingReviewsError extends Error {
  constructor() {
    super('All generated suggestions must be accepted or rejected before finalization.');
    this.name = 'EducationPlanFinalizationPendingReviewsError';
  }
}

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readPedagogicalText(record: UnknownRecord, key: string): string {
  const value = record[key];

  if (typeof value !== 'string') {
    throw new EducationPlanPedagogicalReviewValidationError();
  }

  const normalized = value.trim();

  if (normalized.length === 0 || value.length > pedagogicalFieldMaximumLength) {
    throw new EducationPlanPedagogicalReviewValidationError();
  }

  return value;
}

function parseReviewTarget(value: unknown): EducationPlanPedagogicalReviewTarget {
  if (!isRecord(value)) {
    throw new EducationPlanPedagogicalReviewValidationError();
  }

  const expectedKeys = ['distributionIndex', 'kind', 'lessonNameSnapshot'].sort();
  const actualKeys = Object.keys(value).sort();

  if (
    actualKeys.length !== expectedKeys.length ||
    actualKeys.some((key, index) => key !== expectedKeys[index]) ||
    value['kind'] !== 'PL3_DISTRIBUTION' ||
    typeof value['distributionIndex'] !== 'number' ||
    !Number.isSafeInteger(value['distributionIndex']) ||
    value['distributionIndex'] < 0 ||
    typeof value['lessonNameSnapshot'] !== 'string' ||
    value['lessonNameSnapshot'].trim().length === 0 ||
    value['lessonNameSnapshot'].length > 500
  ) {
    throw new EducationPlanPedagogicalReviewValidationError();
  }

  return {
    kind: 'PL3_DISTRIBUTION',
    distributionIndex: value['distributionIndex'],
    lessonNameSnapshot: value['lessonNameSnapshot'],
  };
}

function parseOptionalReviewTarget(value: unknown): EducationPlanPedagogicalReviewTarget | null {
  return value === null ? null : parseReviewTarget(value);
}

function parseReviewRequest(value: unknown): UpdateEducationPlanPedagogicalSuggestionReviewRequest {
  if (!isRecord(value) || typeof value['action'] !== 'string') {
    throw new EducationPlanPedagogicalReviewValidationError();
  }

  if (value['action'] === 'REJECT') {
    if (Object.keys(value).length !== 1) {
      throw new EducationPlanPedagogicalReviewValidationError();
    }

    return { action: 'REJECT' };
  }

  if (value['action'] === 'ACCEPT') {
    const expectedKeys = ['action', 'target'].sort();
    const actualKeys = Object.keys(value).sort();

    if (
      actualKeys.length !== expectedKeys.length ||
      actualKeys.some((key, index) => key !== expectedKeys[index])
    ) {
      throw new EducationPlanPedagogicalReviewValidationError();
    }

    return {
      action: 'ACCEPT',
      target: parseReviewTarget(value['target']),
    };
  }

  if (value['action'] !== 'EDIT') {
    throw new EducationPlanPedagogicalReviewValidationError();
  }

  const expectedKeys = [
    'action',
    'target',
    'integrationSuggestion',
    'learningActivity',
    'studentDigitalAction',
    'productEvidence',
    'assessmentSuggestion',
    'rationale',
  ].sort();

  const actualKeys = Object.keys(value).sort();

  if (
    actualKeys.length !== expectedKeys.length ||
    actualKeys.some((key, index) => key !== expectedKeys[index])
  ) {
    throw new EducationPlanPedagogicalReviewValidationError();
  }

  return {
    action: 'EDIT',
    target: parseOptionalReviewTarget(value['target']),
    integrationSuggestion: readPedagogicalText(value, 'integrationSuggestion'),
    learningActivity: readPedagogicalText(value, 'learningActivity'),
    studentDigitalAction: readPedagogicalText(value, 'studentDigitalAction'),
    productEvidence: readPedagogicalText(value, 'productEvidence'),
    assessmentSuggestion: readPedagogicalText(value, 'assessmentSuggestion'),
    rationale: readPedagogicalText(value, 'rationale'),
  };
}

function validateUuid(value: string, error: Error): string {
  if (!uuidPattern.test(value)) {
    throw error;
  }

  return value;
}

function toScope(
  principal: AuthenticatedPrincipal,
  educationPlanId: string,
): EducationPlanPedagogicalReviewScope {
  return {
    educationPlanId: validateUuid(
      educationPlanId,
      new EducationPlanDigitalCompetencyNotFoundError(),
    ),
    schoolUnitId: principal.schoolUnitId,
    ownerMembershipId: principal.schoolUnitMembershipId,
  };
}

@Injectable()
export class EducationPlanPedagogicalReviewService {
  private readonly repository: EducationPlanPedagogicalReviewRepository;

  constructor(repository: DrizzlePedagogicalReviewRepository) {
    this.repository = repository;
  }

  async captureGenerationContext(
    principal: AuthenticatedPrincipal,
    educationPlanId: string,
  ): Promise<EducationPlanPedagogicalReviewGenerationContext> {
    const result = await this.repository.readGenerationContext(toScope(principal, educationPlanId));

    if (result.kind === 'OK') {
      return result.value;
    }

    switch (result.kind) {
      case 'PLAN_NOT_FOUND':
        throw new EducationPlanDigitalCompetencyNotFoundError();
      case 'PLAN_FINALIZED':
        throw new EducationPlanPedagogicalReviewPlanFinalizedError();
      case 'INPUT_INCOMPLETE':
        throw new EducationPlanDigitalCompetencyInputIncompleteError();
    }
  }

  async persistGeneratedResult(
    principal: AuthenticatedPrincipal,
    educationPlanId: string,
    expectedPlan: EducationPlanPedagogicalReviewGenerationContext,
    result: EducationPlanPedagogicalSuggestionResult,
  ): Promise<EducationPlanPedagogicalReviewRun> {
    const repositoryResult = await this.repository.persistGeneratedRun({
      scope: toScope(principal, educationPlanId),
      expectedPlan,
      result,
      createdAt: new Date(),
    });

    return this.unwrapRunResult(repositoryResult);
  }

  async getLatest(
    principal: AuthenticatedPrincipal,
    educationPlanId: string,
  ): Promise<EducationPlanPedagogicalReviewRun> {
    const repositoryResult = await this.repository.readLatest(toScope(principal, educationPlanId));

    return this.unwrapRunResult(repositoryResult);
  }

  async updateReview(
    principal: AuthenticatedPrincipal,
    educationPlanId: string,
    reviewId: string,
    request: unknown,
  ): Promise<EducationPlanPedagogicalReviewRun> {
    const parsed = parseReviewRequest(request);

    const repositoryResult = await this.repository.updateReview(
      toScope(principal, educationPlanId),
      validateUuid(reviewId, new EducationPlanPedagogicalReviewNotFoundError()),
      parsed,
      new Date(),
    );

    return this.unwrapRunResult(repositoryResult);
  }

  async finalize(
    principal: AuthenticatedPrincipal,
    educationPlanId: string,
  ): Promise<EducationPlanDetail> {
    const repositoryResult = await this.repository.finalize(
      toScope(principal, educationPlanId),
      new Date(),
    );

    if (repositoryResult.kind === 'OK') {
      return repositoryResult.value;
    }

    switch (repositoryResult.kind) {
      case 'PLAN_NOT_FOUND':
        throw new EducationPlanDigitalCompetencyNotFoundError();
      case 'PLAN_FINALIZED':
        throw new EducationPlanPedagogicalReviewPlanFinalizedError();
      case 'INPUT_INCOMPLETE':
        throw new EducationPlanDigitalCompetencyInputIncompleteError();
      case 'REVIEW_REQUIRED':
        throw new EducationPlanFinalizationReviewRequiredError();
      case 'REVIEW_STALE':
      case 'PLAN_CHANGED':
        throw new EducationPlanPedagogicalReviewStaleError();
      case 'PENDING_REVIEWS':
        throw new EducationPlanFinalizationPendingReviewsError();
      case 'REVIEW_TARGET_INVALID':
        throw new EducationPlanPedagogicalReviewTargetInvalidError();
    }
  }

  private unwrapRunResult(
    result: Awaited<ReturnType<EducationPlanPedagogicalReviewRepository['readLatest']>>,
  ): EducationPlanPedagogicalReviewRun {
    if (result.kind === 'OK') {
      return result.value;
    }

    switch (result.kind) {
      case 'PLAN_NOT_FOUND':
        throw new EducationPlanDigitalCompetencyNotFoundError();
      case 'PLAN_FINALIZED':
        throw new EducationPlanPedagogicalReviewPlanFinalizedError();
      case 'PLAN_CHANGED':
      case 'REVIEW_STALE':
      case 'REVIEW_PROVENANCE_INVALID':
        throw new EducationPlanPedagogicalReviewStaleError();
      case 'REVIEW_NOT_FOUND':
        throw new EducationPlanPedagogicalReviewNotFoundError();
      case 'REVIEW_TARGET_INVALID':
        throw new EducationPlanPedagogicalReviewTargetInvalidError();
      case 'ASSIGNMENT_CONFLICT':
        throw new EducationPlanPedagogicalReviewAssignmentConflictError();
    }
  }
}
