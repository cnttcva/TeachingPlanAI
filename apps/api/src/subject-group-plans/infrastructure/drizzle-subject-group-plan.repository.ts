import type {
  SubjectGroupPlan,
  SubjectGroupPlanDetail,
  SubjectGroupPlanSource,
  SubjectGroupPlanStructuredContentSnapshot,
} from '@teaching-plan-ai/contracts';
import {
  addSubjectGroupPlanSource,
  createSubjectGroupPlanDraft,
  finalizeSubjectGroupPlan,
  readSubjectGroupPlanDetail,
  readSubjectGroupPlanStructuredContent,
  updateSubjectGroupPlanStructuredContent,
} from '@teaching-plan-ai/database';
import { Injectable } from '@nestjs/common';

import type {
  AddSubjectGroupPlanSourceRecord,
  AddSubjectGroupPlanSourceRepositoryResult,
  CreateSubjectGroupPlanRecord,
  CreateSubjectGroupPlanRepositoryResult,
  FinalizeSubjectGroupPlanRecord,
  FinalizeSubjectGroupPlanRepositoryResult,
  ReadSubjectGroupPlanDetailRecord,
  ReadSubjectGroupPlanStructuredContentRecord,
  SubjectGroupPlanRepository,
  UpdateSubjectGroupPlanStructuredContentRecord,
  UpdateSubjectGroupPlanStructuredContentRepositoryResult,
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

function toStructuredContentSnapshot(row: {
  readonly subjectGroupPlanId: string;
  readonly planRevision: number;
  readonly planStatus: 'DRAFT' | 'FINALIZED';
  readonly structuredContent: SubjectGroupPlanStructuredContentSnapshot['structuredContent'];
}): SubjectGroupPlanStructuredContentSnapshot {
  return {
    subjectGroupPlanId: row.subjectGroupPlanId,
    planRevision: row.planRevision,
    planStatus: row.planStatus,
    structuredContent: row.structuredContent,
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

  async readDetail(
    input: ReadSubjectGroupPlanDetailRecord,
  ): Promise<SubjectGroupPlanDetail | null> {
    const result = await readSubjectGroupPlanDetail(this.databaseService.database, input);

    if (result === null) {
      return null;
    }

    return {
      ...toPlanContract(result.plan),
      sources: result.sources.map(toSourceContract),
    };
  }

  async readStructuredContent(
    input: ReadSubjectGroupPlanStructuredContentRecord,
  ): Promise<SubjectGroupPlanStructuredContentSnapshot | null> {
    const row = await readSubjectGroupPlanStructuredContent(
      this.databaseService.database,
      input,
    );

    return row === null ? null : toStructuredContentSnapshot(row);
  }

  async updateStructuredContent(
    input: UpdateSubjectGroupPlanStructuredContentRecord,
  ): Promise<UpdateSubjectGroupPlanStructuredContentRepositoryResult> {
    const result = await updateSubjectGroupPlanStructuredContent(
      this.databaseService.database,
      input,
    );

    if (result.status !== 'UPDATED') {
      return result;
    }

    return {
      status: 'UPDATED',
      snapshot: toStructuredContentSnapshot(result.snapshot),
    };
  }
  async finalize(
    input: FinalizeSubjectGroupPlanRecord,
  ): Promise<FinalizeSubjectGroupPlanRepositoryResult> {
    const result = await finalizeSubjectGroupPlan(this.databaseService.database, input);

    if (result.status !== 'FINALIZED') {
      return result;
    }

    return {
      status: 'FINALIZED',
      plan: toPlanContract(result.plan),
    };
  }
}
