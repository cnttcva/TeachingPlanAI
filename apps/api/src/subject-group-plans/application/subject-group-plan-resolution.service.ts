import type {
  ResolveSubjectGroupPlanConflictRequest,
  SubjectGroupPlanConflictResolution,
} from '@teaching-plan-ai/contracts';

import type { AuthenticatedPrincipal } from '../../authentication/application/authenticated-principal';
import type { CurrentContextIdentity } from '../../current-context/application/current-context.repository-port';
import {
  CurrentContextNotFoundError,
  CurrentContextRoleForbiddenError,
} from '../../current-context/application/current-context.service';
import type { CurrentContextService } from '../../current-context/application/current-context.service';
import type { SubjectGroupPlanResolutionRepository } from './subject-group-plan-resolution.repository-port';

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export type SubjectGroupPlanResolutionConflictReason =
  | 'PLAN_NOT_DRAFT'
  | 'GROUP_NOT_CONFLICT'
  | 'SELECTED_SOURCE_NOT_IN_GROUP'
  | 'SOURCE_SNAPSHOT_MISMATCH';

export class SubjectGroupPlanResolutionValidationError extends Error {
  constructor() {
    super('Subject Group Plan conflict resolution request is invalid.');
    this.name = 'SubjectGroupPlanResolutionValidationError';
  }
}

export class SubjectGroupPlanResolutionForbiddenError extends Error {
  constructor() {
    super('Authenticated principal cannot resolve this Subject Group Plan conflict.');
    this.name = 'SubjectGroupPlanResolutionForbiddenError';
  }
}

export class SubjectGroupPlanResolutionConflictError extends Error {
  constructor(
    readonly reason: SubjectGroupPlanResolutionConflictReason,
    readonly educationPlanId: string | null = null,
  ) {
    super(`Subject Group Plan resolution conflict: ${reason}.`);
    this.name = 'SubjectGroupPlanResolutionConflictError';
  }
}

function validateUuid(value: string): string {
  if (!uuidPattern.test(value)) {
    throw new SubjectGroupPlanResolutionValidationError();
  }

  return value;
}

function validateSubjectName(value: string): string {
  const normalized = value.trim();

  if (normalized.length === 0 || normalized.length > 160) {
    throw new SubjectGroupPlanResolutionValidationError();
  }

  return normalized;
}

function validateGradeLevel(value: number): number {
  if (!Number.isSafeInteger(value) || value < 1 || value > 12) {
    throw new SubjectGroupPlanResolutionValidationError();
  }

  return value;
}

function toCurrentContextIdentity(principal: AuthenticatedPrincipal): CurrentContextIdentity {
  return {
    schoolUnitMembershipId: principal.schoolUnitMembershipId,
    userId: principal.userId,
    schoolUnitId: principal.schoolUnitId,
  };
}

export class SubjectGroupPlanResolutionService {
  constructor(
    private readonly repository: SubjectGroupPlanResolutionRepository,
    private readonly currentContextService: CurrentContextService,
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
        throw new SubjectGroupPlanResolutionForbiddenError();
      }

      throw error;
    }
  }

  async resolve(
    principal: AuthenticatedPrincipal,
    subjectGroupPlanId: string,
    request: ResolveSubjectGroupPlanConflictRequest,
  ): Promise<SubjectGroupPlanConflictResolution> {
    const validatedSubjectGroupPlanId = validateUuid(subjectGroupPlanId);

    const subjectName = validateSubjectName(request.subjectName);

    const gradeLevel = validateGradeLevel(request.gradeLevel);

    const selectedEducationPlanId = validateUuid(request.selectedEducationPlanId);

    await this.requireSubjectGroupLeader(principal);

    const result = await this.repository.resolve({
      schoolUnitId: principal.schoolUnitId,
      actorMembershipId: principal.schoolUnitMembershipId,
      subjectGroupPlanId: validatedSubjectGroupPlanId,
      subjectName,
      gradeLevel,
      selectedEducationPlanId,
    });

    switch (result.status) {
      case 'RESOLVED':
        return result.resolution;

      case 'FORBIDDEN':
        throw new SubjectGroupPlanResolutionForbiddenError();

      case 'PLAN_NOT_DRAFT':
        throw new SubjectGroupPlanResolutionConflictError('PLAN_NOT_DRAFT');

      case 'GROUP_NOT_CONFLICT':
        throw new SubjectGroupPlanResolutionConflictError('GROUP_NOT_CONFLICT');

      case 'SELECTED_SOURCE_NOT_IN_GROUP':
        throw new SubjectGroupPlanResolutionConflictError('SELECTED_SOURCE_NOT_IN_GROUP');

      case 'SOURCE_SNAPSHOT_MISMATCH':
        throw new SubjectGroupPlanResolutionConflictError(
          'SOURCE_SNAPSHOT_MISMATCH',
          result.educationPlanId,
        );
    }
  }
}
