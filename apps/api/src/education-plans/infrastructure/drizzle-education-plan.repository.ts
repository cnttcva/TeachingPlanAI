import type {
  EducationPlan as EducationPlanContract,
  EducationPlanDetail,
  EducationPlanStructuredContentSnapshot,
} from '@teaching-plan-ai/contracts';
import {
  createEducationPlan,
  deleteDraftEducationPlan,
  listEducationPlansByOwner,
  readEducationPlanById,
  readEducationPlanStructuredContent,
  updateEducationPlanAdministrativeMetadata,
  updateEducationPlanConditions,
  updateEducationPlanContent,
  updateEducationPlanDocumentImport,
  updateEducationPlanStructuredContent,
  updateEducationPlanSummary,
  type DatabaseEducationPlanStructuredContentSnapshot,
  type DatabaseUpdatedEducationPlanStructuredContentSnapshot,
  type EducationPlan as DatabaseEducationPlan,
} from '@teaching-plan-ai/database';
import { Injectable } from '@nestjs/common';

import type {
  CreateEducationPlanRecord,
  DeleteEducationPlanRecord,
  EducationPlanOwnerScope,
  EducationPlanRepository,
  ReadEducationPlanRecord,
  UpdateEducationPlanAdministrativeMetadataRecord,
  UpdateEducationPlanConditionsRecord,
  UpdateEducationPlanContentRecord,
  UpdateEducationPlanDocumentImportRecord,
  UpdateEducationPlanStructuredContentRecord,
  UpdateEducationPlanSummaryRecord,
} from '../application/education-plan.repository-port';
// eslint-disable-next-line @typescript-eslint/consistent-type-imports -- NestJS dependency injection requires the runtime class.
import { DatabaseService } from '../../infrastructure/database/database.service';

function toContract(row: DatabaseEducationPlan): EducationPlanContract {
  return {
    id: row.id,
    title: row.title,
    academicYear: row.academicYear,
    subjectName: row.subjectName,
    gradeLevel: row.gradeLevel,
    status: row.status,
    previousPlanId: row.previousPlanId,
    planVersion: row.planVersion,
    revision: row.revision,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    finalizedAt: row.finalizedAt?.toISOString() ?? null,
  };
}

function toDetailContract(row: DatabaseEducationPlan): EducationPlanDetail {
  return {
    ...toContract(row),
    contentText: row.contentText,
    conditions: row.conditions,
    subjectGroupName: row.subjectGroupName,
    signingPlace: row.signingPlace,
    signingDate: row.signingDate,
  };
}

function toStructuredContentSnapshot(
  row:
    | DatabaseEducationPlanStructuredContentSnapshot
    | DatabaseUpdatedEducationPlanStructuredContentSnapshot,
): EducationPlanStructuredContentSnapshot {
  return {
    educationPlanId: row.educationPlanId,
    planRevision: row.planRevision,
    planStatus: row.planStatus,
    structuredContent: row.structuredContent,
  };
}

@Injectable()
export class DrizzleEducationPlanRepository implements EducationPlanRepository {
  constructor(private readonly databaseService: DatabaseService) {}

  async create(input: CreateEducationPlanRecord): Promise<EducationPlanContract> {
    const row = await createEducationPlan(this.databaseService.database, input);

    return toContract(row);
  }

  async listByOwner(scope: EducationPlanOwnerScope): Promise<readonly EducationPlanContract[]> {
    const rows = await listEducationPlansByOwner(this.databaseService.database, scope);

    return rows.map(toContract);
  }

  async readById(input: ReadEducationPlanRecord): Promise<EducationPlanDetail | null> {
    const row = await readEducationPlanById(this.databaseService.database, input);

    return row === null ? null : toDetailContract(row);
  }

  async updateContent(
    input: UpdateEducationPlanContentRecord,
  ): Promise<EducationPlanDetail | null> {
    const row = await updateEducationPlanContent(this.databaseService.database, input);

    return row === null ? null : toDetailContract(row);
  }

  async updateConditions(
    input: UpdateEducationPlanConditionsRecord,
  ): Promise<EducationPlanDetail | null> {
    const row = await updateEducationPlanConditions(this.databaseService.database, input);

    return row === null ? null : toDetailContract(row);
  }

  async updateAdministrativeMetadata(
    input: UpdateEducationPlanAdministrativeMetadataRecord,
  ): Promise<EducationPlanDetail | null> {
    const row = await updateEducationPlanAdministrativeMetadata(
      this.databaseService.database,
      input,
    );

    return row === null ? null : toDetailContract(row);
  }
  async readStructuredContent(
    input: ReadEducationPlanRecord,
  ): Promise<EducationPlanStructuredContentSnapshot | null> {
    const row = await readEducationPlanStructuredContent(this.databaseService.database, input);

    return row === null ? null : toStructuredContentSnapshot(row);
  }

  async updateStructuredContent(
    input: UpdateEducationPlanStructuredContentRecord,
  ): Promise<EducationPlanStructuredContentSnapshot | null> {
    const row = await updateEducationPlanStructuredContent(this.databaseService.database, input);

    return row === null ? null : toStructuredContentSnapshot(row);
  }

  async updateImportedDocument(
    input: UpdateEducationPlanDocumentImportRecord,
  ): Promise<EducationPlanDetail | null> {
    const row = await updateEducationPlanDocumentImport(this.databaseService.database, input);

    return row === null ? null : toDetailContract(row);
  }

  async updateSummary(
    input: UpdateEducationPlanSummaryRecord,
  ): Promise<EducationPlanContract | null> {
    const row = await updateEducationPlanSummary(this.databaseService.database, input);

    return row === null ? null : toContract(row);
  }

  async deleteDraft(input: DeleteEducationPlanRecord): Promise<boolean> {
    return await deleteDraftEducationPlan(this.databaseService.database, input);
  }
}
