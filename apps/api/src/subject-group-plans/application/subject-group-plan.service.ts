import type {
  SubjectGroupPlan,
  SubjectGroupPlanDetail,
  SubjectGroupPlanSource,
} from '@teaching-plan-ai/contracts';

import type { AuthenticatedPrincipal } from '../../authentication/application/authenticated-principal';
import type { CurrentContextIdentity } from '../../current-context/application/current-context.repository-port';
import {
  CurrentContextNotFoundError,
  CurrentContextRoleForbiddenError,
} from '../../current-context/application/current-context.service';
import type { CurrentContextService } from '../../current-context/application/current-context.service';
import type { SubjectGroupPlanRepository } from './subject-group-plan.repository-port';

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export type SubjectGroupPlanConflictReason =
  'PLAN_ALREADY_EXISTS' | 'PLAN_NOT_DRAFT' | 'SOURCE_NOT_ELIGIBLE' | 'SOURCE_ALREADY_ADDED';

export class SubjectGroupPlanValidationError extends Error {
  constructor() {
    super('Subject Group Plan request is invalid.');
    this.name = 'SubjectGroupPlanValidationError';
  }
}

export class SubjectGroupPlanForbiddenError extends Error {
  constructor() {
    super('Authenticated principal cannot manage this Subject Group Plan.');
    this.name = 'SubjectGroupPlanForbiddenError';
  }
}

export class SubjectGroupPlanConflictError extends Error {
  constructor(readonly reason: SubjectGroupPlanConflictReason) {
    super(`Subject Group Plan conflict: ${reason}.`);
    this.name = 'SubjectGroupPlanConflictError';
  }
}

function validateUuid(value: string): string {
  if (!uuidPattern.test(value)) {
    throw new SubjectGroupPlanValidationError();
  }

  return value;
}

function validateAcademicYear(value: string): string {
  const normalized = value.trim();
  const result = /^([0-9]{4})-([0-9]{4})$/.exec(normalized);

  if (result === null) {
    throw new SubjectGroupPlanValidationError();
  }

  const startYear = Number(result[1]);
  const endYear = Number(result[2]);

  if (endYear !== startYear + 1) {
    throw new SubjectGroupPlanValidationError();
  }

  return normalized;
}

function toCurrentContextIdentity(principal: AuthenticatedPrincipal): CurrentContextIdentity {
  return {
    schoolUnitMembershipId: principal.schoolUnitMembershipId,
    userId: principal.userId,
    schoolUnitId: principal.schoolUnitId,
  };
}

export class SubjectGroupPlanService {
  constructor(
    private readonly repository: SubjectGroupPlanRepository,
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
        throw new SubjectGroupPlanForbiddenError();
      }

      throw error;
    }
  }

  async createDraft(
    principal: AuthenticatedPrincipal,
    subjectGroupId: string,
    academicYear: string,
  ): Promise<SubjectGroupPlan> {
    const validatedSubjectGroupId = validateUuid(subjectGroupId);
    const validatedAcademicYear = validateAcademicYear(academicYear);

    await this.requireSubjectGroupLeader(principal);

    const result = await this.repository.createDraft({
      schoolUnitId: principal.schoolUnitId,
      actorMembershipId: principal.schoolUnitMembershipId,
      subjectGroupId: validatedSubjectGroupId,
      academicYear: validatedAcademicYear,
    });

    if (result.status === 'FORBIDDEN') {
      throw new SubjectGroupPlanForbiddenError();
    }

    if (result.status === 'ALREADY_EXISTS') {
      throw new SubjectGroupPlanConflictError('PLAN_ALREADY_EXISTS');
    }

    return result.plan;
  }

  async addSource(
    principal: AuthenticatedPrincipal,
    subjectGroupPlanId: string,
    educationPlanId: string,
  ): Promise<SubjectGroupPlanSource> {
    const validatedSubjectGroupPlanId = validateUuid(subjectGroupPlanId);
    const validatedEducationPlanId = validateUuid(educationPlanId);

    await this.requireSubjectGroupLeader(principal);

    const result = await this.repository.addSource({
      schoolUnitId: principal.schoolUnitId,
      actorMembershipId: principal.schoolUnitMembershipId,
      subjectGroupPlanId: validatedSubjectGroupPlanId,
      educationPlanId: validatedEducationPlanId,
    });

    switch (result.status) {
      case 'ADDED':
        return result.source;

      case 'FORBIDDEN':
        throw new SubjectGroupPlanForbiddenError();

      case 'PLAN_NOT_DRAFT':
        throw new SubjectGroupPlanConflictError('PLAN_NOT_DRAFT');

      case 'SOURCE_NOT_ELIGIBLE':
        throw new SubjectGroupPlanConflictError('SOURCE_NOT_ELIGIBLE');

      case 'ALREADY_ADDED':
        throw new SubjectGroupPlanConflictError('SOURCE_ALREADY_ADDED');
    }
  }

  async readDetail(
    principal: AuthenticatedPrincipal,
    subjectGroupPlanId: string,
  ): Promise<SubjectGroupPlanDetail> {
    const validatedSubjectGroupPlanId = validateUuid(subjectGroupPlanId);

    await this.requireSubjectGroupLeader(principal);

    const detail = await this.repository.readDetail({
      schoolUnitId: principal.schoolUnitId,
      actorMembershipId: principal.schoolUnitMembershipId,
      subjectGroupPlanId: validatedSubjectGroupPlanId,
    });

    if (detail === null) {
      throw new SubjectGroupPlanForbiddenError();
    }

    return detail;
  }
}
