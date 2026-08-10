import type {
  EducationPlan as EducationPlanContract,
  EducationPlanDetail,
} from '@teaching-plan-ai/contracts';
import {
  createEducationPlan,
  listEducationPlansByOwner,
  readEducationPlanById,
  updateEducationPlanConditions,
  updateEducationPlanContent,
  type EducationPlan as DatabaseEducationPlan,
} from '@teaching-plan-ai/database';
import { Injectable } from '@nestjs/common';

import type {
  CreateEducationPlanRecord,
  EducationPlanOwnerScope,
  EducationPlanRepository,
  ReadEducationPlanRecord,
  UpdateEducationPlanConditionsRecord,
  UpdateEducationPlanContentRecord,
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
}
