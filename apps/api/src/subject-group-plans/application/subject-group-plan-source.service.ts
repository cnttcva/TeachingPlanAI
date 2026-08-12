import type {
  SubjectGroupPlanWorkspaceContext,
  SubjectGroupPl3SourceCandidate,
} from '@teaching-plan-ai/contracts';

import type { AuthenticatedPrincipal } from '../../authentication/application/authenticated-principal';
import type { CurrentContextIdentity } from '../../current-context/application/current-context.repository-port';
import {
  CurrentContextNotFoundError,
  CurrentContextRoleForbiddenError,
} from '../../current-context/application/current-context.service';
import type { CurrentContextService } from '../../current-context/application/current-context.service';
import type { SubjectGroupPlanSourceRepository } from './subject-group-plan-source.repository-port';

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export class SubjectGroupPlanSourceValidationError extends Error {
  constructor() {
    super('Subject Group PL III source request is invalid.');
    this.name = 'SubjectGroupPlanSourceValidationError';
  }
}

export class SubjectGroupPlanSourceForbiddenError extends Error {
  constructor() {
    super('Authenticated principal cannot access this Subject Group.');
    this.name = 'SubjectGroupPlanSourceForbiddenError';
  }
}

function validateSubjectGroupId(value: string): string {
  if (!uuidPattern.test(value)) {
    throw new SubjectGroupPlanSourceValidationError();
  }

  return value;
}

function validateAcademicYear(value: string): string {
  const normalized = value.trim();
  const match = /^([0-9]{4})-([0-9]{4})$/.exec(normalized);

  if (match === null) {
    throw new SubjectGroupPlanSourceValidationError();
  }

  const startYear = Number(match[1]);
  const endYear = Number(match[2]);

  if (endYear !== startYear + 1) {
    throw new SubjectGroupPlanSourceValidationError();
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

export class SubjectGroupPlanSourceService {
  constructor(
    private readonly repository: SubjectGroupPlanSourceRepository,
    private readonly currentContextService: CurrentContextService,
  ) {}

  async listFinalizedCandidates(
    principal: AuthenticatedPrincipal,
    subjectGroupId: string,
    academicYear: string,
  ): Promise<readonly SubjectGroupPl3SourceCandidate[]> {
    const validatedSubjectGroupId = validateSubjectGroupId(subjectGroupId);
    const validatedAcademicYear = validateAcademicYear(academicYear);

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
        throw new SubjectGroupPlanSourceForbiddenError();
      }

      throw error;
    }

    const candidates = await this.repository.listFinalizedCandidates({
      schoolUnitId: principal.schoolUnitId,
      actorMembershipId: principal.schoolUnitMembershipId,
      subjectGroupId: validatedSubjectGroupId,
      academicYear: validatedAcademicYear,
    });

    if (candidates === null) {
      throw new SubjectGroupPlanSourceForbiddenError();
    }

    return candidates;
  }

  async readWorkspaceContext(
    principal: AuthenticatedPrincipal,
    academicYear: string,
  ): Promise<SubjectGroupPlanWorkspaceContext> {
    const validatedAcademicYear = validateAcademicYear(academicYear);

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
        throw new SubjectGroupPlanSourceForbiddenError();
      }

      throw error;
    }

    const context = await this.repository.readWorkspaceContext({
      schoolUnitId: principal.schoolUnitId,
      actorMembershipId: principal.schoolUnitMembershipId,
      academicYear: validatedAcademicYear,
    });

    if (context === null) {
      throw new SubjectGroupPlanSourceForbiddenError();
    }

    return context;
  }
}
