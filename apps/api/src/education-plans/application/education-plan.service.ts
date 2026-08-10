import type { CreateEducationPlanRequest, EducationPlan } from '@teaching-plan-ai/contracts';

import type { AuthenticatedPrincipal } from '../../authentication/application/authenticated-principal';
import type {
  EducationPlanRepository,
  EducationPlanOwnerScope,
} from './education-plan.repository-port';

type UnknownRecord = Record<string, unknown>;

export class EducationPlanValidationError extends Error {
  constructor() {
    super('Education Plan request is invalid.');
    this.name = 'EducationPlanValidationError';
  }
}

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readRequiredString(record: UnknownRecord, key: string, maxLength: number): string {
  const value = record[key];

  if (typeof value !== 'string') {
    throw new EducationPlanValidationError();
  }

  const normalized = value.trim();

  if (normalized.length === 0 || normalized.length > maxLength) {
    throw new EducationPlanValidationError();
  }

  return normalized;
}

function readAcademicYear(record: UnknownRecord): string {
  const academicYear = readRequiredString(record, 'academicYear', 9);
  const match = /^([0-9]{4})-([0-9]{4})$/.exec(academicYear);

  if (match === null) {
    throw new EducationPlanValidationError();
  }

  const startYear = Number(match[1]);
  const endYear = Number(match[2]);

  if (endYear !== startYear + 1) {
    throw new EducationPlanValidationError();
  }

  return academicYear;
}

function readGradeLevel(record: UnknownRecord): number {
  const value = record['gradeLevel'];

  if (typeof value !== 'number' || !Number.isInteger(value) || value < 1 || value > 12) {
    throw new EducationPlanValidationError();
  }

  return value;
}

function parseCreateRequest(value: unknown): CreateEducationPlanRequest {
  if (!isRecord(value)) {
    throw new EducationPlanValidationError();
  }

  return {
    title: readRequiredString(value, 'title', 240),
    academicYear: readAcademicYear(value),
    subjectName: readRequiredString(value, 'subjectName', 160),
    gradeLevel: readGradeLevel(value),
  };
}

function getOwnerScope(principal: AuthenticatedPrincipal): EducationPlanOwnerScope {
  return {
    schoolUnitId: principal.schoolUnitId,
    ownerMembershipId: principal.schoolUnitMembershipId,
  };
}

export class EducationPlanService {
  constructor(
    private readonly educationPlanRepository: EducationPlanRepository,
    private readonly now: () => Date = () => new Date(),
  ) {}

  async create(principal: AuthenticatedPrincipal, request: unknown): Promise<EducationPlan> {
    const input = parseCreateRequest(request);

    return await this.educationPlanRepository.create({
      ...getOwnerScope(principal),
      title: input.title,
      academicYear: input.academicYear,
      subjectName: input.subjectName,
      gradeLevel: input.gradeLevel,
      createdAt: this.now(),
    });
  }

  async list(principal: AuthenticatedPrincipal): Promise<readonly EducationPlan[]> {
    return await this.educationPlanRepository.listByOwner(getOwnerScope(principal));
  }
}
