import type { SubjectGroupPlan, SubjectGroupPlanSource } from '@teaching-plan-ai/contracts';
import { addSubjectGroupPlanSource, createSubjectGroupPlanDraft } from '@teaching-plan-ai/database';
import { Injectable } from '@nestjs/common';

import type {
  AddSubjectGroupPlanSourceRecord,
  AddSubjectGroupPlanSourceRepositoryResult,
  CreateSubjectGroupPlanRecord,
  CreateSubjectGroupPlanRepositoryResult,
  SubjectGroupPlanRepository,
} from '../application/subject-group-plan.repository-port';
// eslint-disable-next-line @typescript-eslint/consistent-type-imports -- NestJS dependency injection requires the runtime class.
import { DatabaseService } from '../../infrastructure/database/database.service';

function toPlanContract(row: {
  readonly id: string;
  readonly subjectGroupId: string;
  readonly academicYear: string;
  readonly status: 'DRAFT' | 'FINALIZED';
  readonly revision: number;
  readonly createdAt: Date;
  readonly updatedAt: Date;
  readonly finalizedAt: Date | null;
}): SubjectGroupPlan {
  return {
    id: row.id,
    subjectGroupId: row.subjectGroupId,
    academicYear: row.academicYear,
    status: row.status,
    revision: row.revision,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    finalizedAt: row.finalizedAt?.toISOString() ?? null,
  };
}

function toSourceContract(row: {
  readonly educationPlanId: string;
  readonly sourceRevision: number;
  readonly sourceFinalizedAt: Date;
}): SubjectGroupPlanSource {
  return {
    educationPlanId: row.educationPlanId,
    sourceRevision: row.sourceRevision,
    sourceFinalizedAt: row.sourceFinalizedAt.toISOString(),
  };
}

@Injectable()
export class DrizzleSubjectGroupPlanRepository implements SubjectGroupPlanRepository {
  constructor(private readonly databaseService: DatabaseService) {}

  async createDraft(
    input: CreateSubjectGroupPlanRecord,
  ): Promise<CreateSubjectGroupPlanRepositoryResult> {
    const result = await createSubjectGroupPlanDraft(this.databaseService.database, input);

    if (result.status !== 'CREATED') {
      return result;
    }

    return {
      status: 'CREATED',
      plan: toPlanContract(result.plan),
    };
  }

  async addSource(
    input: AddSubjectGroupPlanSourceRecord,
  ): Promise<AddSubjectGroupPlanSourceRepositoryResult> {
    const result = await addSubjectGroupPlanSource(this.databaseService.database, input);

    if (result.status !== 'ADDED') {
      return result;
    }

    return {
      status: 'ADDED',
      source: toSourceContract(result.source),
    };
  }
}
