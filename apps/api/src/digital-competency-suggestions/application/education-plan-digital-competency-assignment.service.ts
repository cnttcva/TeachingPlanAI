import type {
  CreateEducationPlanDigitalCompetencyAssignmentRequest,
  EducationPlanDigitalCompetencyAssignment,
  EducationPlanDigitalCompetencyAssignmentEditableContent,
  EducationPlanDigitalCompetencyAssignmentList,
  EducationPlanDigitalCompetencyAssignmentOptionList,
  EducationPlanDigitalCompetencyAssignmentTarget,
  RemoveEducationPlanDigitalCompetencyAssignmentRequest,
  UpdateEducationPlanDigitalCompetencyAssignmentRequest,
} from '@teaching-plan-ai/contracts';

import type { AuthenticatedPrincipal } from '../../authentication/application/authenticated-principal';
import type {
  EducationPlanDigitalCompetencyAssignmentOwnerScope,
  EducationPlanDigitalCompetencyAssignmentRepository,
} from './education-plan-digital-competency-assignment.repository-port';

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const pedagogicalFieldMaximumLength = 4_000;
const lessonNameMaximumLength = 500;

type UnknownRecord = Record<string, unknown>;

export class EducationPlanDigitalCompetencyAssignmentsNotFoundError extends Error {
  constructor() {
    super('Education Plan was not found.');
    this.name = 'EducationPlanDigitalCompetencyAssignmentsNotFoundError';
  }
}

export class EducationPlanDigitalCompetencyAssignmentNotFoundError extends Error {
  constructor() {
    super('Digital Competency assignment was not found.');
    this.name = 'EducationPlanDigitalCompetencyAssignmentNotFoundError';
  }
}

export class EducationPlanDigitalCompetencyAssignmentValidationError extends Error {
  constructor() {
    super('Digital Competency assignment request is invalid.');
    this.name = 'EducationPlanDigitalCompetencyAssignmentValidationError';
  }
}

export class EducationPlanDigitalCompetencyAssignmentPlanFinalizedError extends Error {
  constructor() {
    super('Education Plan is already finalized.');
    this.name = 'EducationPlanDigitalCompetencyAssignmentPlanFinalizedError';
  }
}

export class EducationPlanDigitalCompetencyAssignmentTargetInvalidError extends Error {
  constructor() {
    super('Digital Competency assignment target does not match current PL III content.');
    this.name = 'EducationPlanDigitalCompetencyAssignmentTargetInvalidError';
  }
}

export class EducationPlanDigitalCompetencyAssignmentComponentInvalidError extends Error {
  constructor() {
    super('Digital Competency component is not valid for the current Education Plan grade.');
    this.name = 'EducationPlanDigitalCompetencyAssignmentComponentInvalidError';
  }
}

export class EducationPlanDigitalCompetencyAssignmentConflictError extends Error {
  constructor() {
    super('An active Digital Competency assignment already exists for this lesson and component.');
    this.name = 'EducationPlanDigitalCompetencyAssignmentConflictError';
  }
}

export class EducationPlanDigitalCompetencyAssignmentStaleError extends Error {
  constructor() {
    super('Digital Competency assignment no longer matches the current revision.');
    this.name = 'EducationPlanDigitalCompetencyAssignmentStaleError';
  }
}

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function hasExactKeys(record: UnknownRecord, expectedKeys: readonly string[]): boolean {
  const actualKeys = Object.keys(record).sort();
  const sortedExpected = [...expectedKeys].sort();

  return (
    actualKeys.length === sortedExpected.length &&
    actualKeys.every((key, index) => key === sortedExpected[index])
  );
}

function validatePlanId(id: string): string {
  if (!uuidPattern.test(id)) {
    throw new EducationPlanDigitalCompetencyAssignmentsNotFoundError();
  }

  return id;
}

function validateAssignmentId(id: string): string {
  if (!uuidPattern.test(id)) {
    throw new EducationPlanDigitalCompetencyAssignmentNotFoundError();
  }

  return id;
}

function readRequiredText(record: UnknownRecord, key: string): string {
  const value = record[key];

  if (typeof value !== 'string') {
    throw new EducationPlanDigitalCompetencyAssignmentValidationError();
  }

  const normalized = value.trim();

  if (normalized.length === 0 || value.length > pedagogicalFieldMaximumLength) {
    throw new EducationPlanDigitalCompetencyAssignmentValidationError();
  }

  return normalized;
}

function readSafetyEthicsNote(record: UnknownRecord): string | null {
  const value = record['safetyEthicsNote'];

  if (value === null) {
    return null;
  }

  if (typeof value !== 'string') {
    throw new EducationPlanDigitalCompetencyAssignmentValidationError();
  }

  const normalized = value.trim();

  if (normalized.length === 0 || value.length > pedagogicalFieldMaximumLength) {
    throw new EducationPlanDigitalCompetencyAssignmentValidationError();
  }

  return normalized;
}

function parseEditableContent(
  record: UnknownRecord,
): EducationPlanDigitalCompetencyAssignmentEditableContent {
  return {
    integrationSuggestion: readRequiredText(record, 'integrationSuggestion'),
    learningActivity: readRequiredText(record, 'learningActivity'),
    studentDigitalAction: readRequiredText(record, 'studentDigitalAction'),
    productEvidence: readRequiredText(record, 'productEvidence'),
    assessmentSuggestion: readRequiredText(record, 'assessmentSuggestion'),
    rationale: readRequiredText(record, 'rationale'),
    safetyEthicsNote: readSafetyEthicsNote(record),
  };
}

function parseTarget(value: unknown): EducationPlanDigitalCompetencyAssignmentTarget {
  if (!isRecord(value)) {
    throw new EducationPlanDigitalCompetencyAssignmentValidationError();
  }

  if (
    !hasExactKeys(value, ['kind', 'distributionIndex', 'lessonNameSnapshot']) ||
    value['kind'] !== 'PL3_DISTRIBUTION' ||
    typeof value['distributionIndex'] !== 'number' ||
    !Number.isSafeInteger(value['distributionIndex']) ||
    value['distributionIndex'] < 0 ||
    typeof value['lessonNameSnapshot'] !== 'string' ||
    value['lessonNameSnapshot'].trim().length === 0 ||
    value['lessonNameSnapshot'].length > lessonNameMaximumLength
  ) {
    throw new EducationPlanDigitalCompetencyAssignmentValidationError();
  }

  return {
    kind: 'PL3_DISTRIBUTION',
    distributionIndex: value['distributionIndex'],
    lessonNameSnapshot: value['lessonNameSnapshot'],
  };
}

function parseCreateRequest(value: unknown): CreateEducationPlanDigitalCompetencyAssignmentRequest {
  if (!isRecord(value)) {
    throw new EducationPlanDigitalCompetencyAssignmentValidationError();
  }

  if (
    !hasExactKeys(value, [
      'target',
      'digitalCompetencyComponentId',
      'integrationSuggestion',
      'learningActivity',
      'studentDigitalAction',
      'productEvidence',
      'assessmentSuggestion',
      'rationale',
      'safetyEthicsNote',
    ]) ||
    typeof value['digitalCompetencyComponentId'] !== 'string' ||
    !uuidPattern.test(value['digitalCompetencyComponentId'])
  ) {
    throw new EducationPlanDigitalCompetencyAssignmentValidationError();
  }

  return {
    target: parseTarget(value['target']),
    digitalCompetencyComponentId: value['digitalCompetencyComponentId'],
    ...parseEditableContent(value),
  };
}

function readExpectedRevision(record: UnknownRecord): number {
  const value = record['expectedRevision'];

  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 1) {
    throw new EducationPlanDigitalCompetencyAssignmentValidationError();
  }

  return value;
}

function parseUpdateRequest(value: unknown): UpdateEducationPlanDigitalCompetencyAssignmentRequest {
  if (!isRecord(value)) {
    throw new EducationPlanDigitalCompetencyAssignmentValidationError();
  }

  if (
    !hasExactKeys(value, [
      'expectedRevision',
      'integrationSuggestion',
      'learningActivity',
      'studentDigitalAction',
      'productEvidence',
      'assessmentSuggestion',
      'rationale',
      'safetyEthicsNote',
    ])
  ) {
    throw new EducationPlanDigitalCompetencyAssignmentValidationError();
  }

  return {
    expectedRevision: readExpectedRevision(value),
    ...parseEditableContent(value),
  };
}

function parseRemoveRequest(value: unknown): RemoveEducationPlanDigitalCompetencyAssignmentRequest {
  if (!isRecord(value) || !hasExactKeys(value, ['expectedRevision'])) {
    throw new EducationPlanDigitalCompetencyAssignmentValidationError();
  }

  return {
    expectedRevision: readExpectedRevision(value),
  };
}

function toScope(
  principal: AuthenticatedPrincipal,
  educationPlanId: string,
): EducationPlanDigitalCompetencyAssignmentOwnerScope {
  return {
    educationPlanId: validatePlanId(educationPlanId),
    schoolUnitId: principal.schoolUnitId,
    ownerMembershipId: principal.schoolUnitMembershipId,
  };
}

export class EducationPlanDigitalCompetencyAssignmentService {
  constructor(private readonly repository: EducationPlanDigitalCompetencyAssignmentRepository) {}

  async listActive(
    principal: AuthenticatedPrincipal,
    educationPlanId: string,
  ): Promise<EducationPlanDigitalCompetencyAssignmentList> {
    const result = await this.repository.listActiveOwnedAssignments(
      toScope(principal, educationPlanId),
    );

    if (result === null) {
      throw new EducationPlanDigitalCompetencyAssignmentsNotFoundError();
    }

    return result;
  }

  async listManualOptions(
    principal: AuthenticatedPrincipal,
    educationPlanId: string,
  ): Promise<EducationPlanDigitalCompetencyAssignmentOptionList> {
    const result = await this.repository.listManualOptions(toScope(principal, educationPlanId));

    switch (result.kind) {
      case 'OK':
        return result.value;
      case 'PLAN_NOT_FOUND':
        throw new EducationPlanDigitalCompetencyAssignmentsNotFoundError();
      case 'PLAN_FINALIZED':
        throw new EducationPlanDigitalCompetencyAssignmentPlanFinalizedError();
      case 'UNSUPPORTED_GRADE':
        throw new EducationPlanDigitalCompetencyAssignmentValidationError();
    }
  }

  async createManual(
    principal: AuthenticatedPrincipal,
    educationPlanId: string,
    request: unknown,
  ): Promise<EducationPlanDigitalCompetencyAssignment> {
    const result = await this.repository.createManualAssignment(
      toScope(principal, educationPlanId),
      parseCreateRequest(request),
      new Date(),
    );

    switch (result.kind) {
      case 'OK':
        return result.value;
      case 'PLAN_NOT_FOUND':
        throw new EducationPlanDigitalCompetencyAssignmentsNotFoundError();
      case 'PLAN_FINALIZED':
        throw new EducationPlanDigitalCompetencyAssignmentPlanFinalizedError();
      case 'TARGET_INVALID':
        throw new EducationPlanDigitalCompetencyAssignmentTargetInvalidError();
      case 'COMPONENT_INVALID':
        throw new EducationPlanDigitalCompetencyAssignmentComponentInvalidError();
      case 'CONFLICT':
        throw new EducationPlanDigitalCompetencyAssignmentConflictError();
      case 'PLAN_CHANGED':
        throw new EducationPlanDigitalCompetencyAssignmentStaleError();
    }
  }

  async update(
    principal: AuthenticatedPrincipal,
    educationPlanId: string,
    assignmentId: string,
    request: unknown,
  ): Promise<EducationPlanDigitalCompetencyAssignment> {
    const result = await this.repository.updateAssignment(
      toScope(principal, educationPlanId),
      validateAssignmentId(assignmentId),
      parseUpdateRequest(request),
      new Date(),
    );

    return this.unwrapMutationResult(result);
  }

  async remove(
    principal: AuthenticatedPrincipal,
    educationPlanId: string,
    assignmentId: string,
    request: unknown,
  ): Promise<EducationPlanDigitalCompetencyAssignment> {
    const result = await this.repository.removeAssignment(
      toScope(principal, educationPlanId),
      validateAssignmentId(assignmentId),
      parseRemoveRequest(request),
      new Date(),
    );

    return this.unwrapMutationResult(result);
  }

  private unwrapMutationResult(
    result: Awaited<
      ReturnType<EducationPlanDigitalCompetencyAssignmentRepository['updateAssignment']>
    >,
  ): EducationPlanDigitalCompetencyAssignment {
    switch (result.kind) {
      case 'OK':
        return result.value;
      case 'PLAN_NOT_FOUND':
        throw new EducationPlanDigitalCompetencyAssignmentsNotFoundError();
      case 'PLAN_FINALIZED':
        throw new EducationPlanDigitalCompetencyAssignmentPlanFinalizedError();
      case 'ASSIGNMENT_NOT_FOUND':
        throw new EducationPlanDigitalCompetencyAssignmentNotFoundError();
      case 'PLAN_CHANGED':
      case 'ASSIGNMENT_CHANGED':
        throw new EducationPlanDigitalCompetencyAssignmentStaleError();
    }
  }
}
