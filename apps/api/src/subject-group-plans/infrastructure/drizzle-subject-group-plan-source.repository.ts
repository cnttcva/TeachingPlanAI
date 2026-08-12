import type {
  SubjectGroupPlanWorkspaceContext,
  SubjectGroupPl3SourceCandidate,
} from '@teaching-plan-ai/contracts';
import {
  listSubjectGroupPl3SourceCandidates,
  readSubjectGroupPlanWorkspaceContext,
} from '@teaching-plan-ai/database';
import { Injectable } from '@nestjs/common';

import type {
  SubjectGroupPlanSourceRepository,
  SubjectGroupPlanSourceScope,
  SubjectGroupPlanWorkspaceContextScope,
} from '../application/subject-group-plan-source.repository-port';
// eslint-disable-next-line @typescript-eslint/consistent-type-imports -- NestJS dependency injection requires the runtime class.
import { DatabaseService } from '../../infrastructure/database/database.service';

@Injectable()
export class DrizzleSubjectGroupPlanSourceRepository implements SubjectGroupPlanSourceRepository {
  constructor(private readonly databaseService: DatabaseService) {}

  async listFinalizedCandidates(
    scope: SubjectGroupPlanSourceScope,
  ): Promise<readonly SubjectGroupPl3SourceCandidate[] | null> {
    const rows = await listSubjectGroupPl3SourceCandidates(this.databaseService.database, scope);

    if (rows === null) {
      return null;
    }

    return rows.map((row) => ({
      educationPlanId: row.educationPlanId,
      title: row.title,
      academicYear: row.academicYear,
      subjectName: row.subjectName,
      gradeLevel: row.gradeLevel,
      teacherName: row.teacherName,
      sourceRevision: row.sourceRevision,
      sourceFinalizedAt: row.sourceFinalizedAt.toISOString(),
    }));
  }

  async readWorkspaceContext(
    scope: SubjectGroupPlanWorkspaceContextScope,
  ): Promise<SubjectGroupPlanWorkspaceContext | null> {
    const row = await readSubjectGroupPlanWorkspaceContext(this.databaseService.database, scope);

    if (row === null) {
      return null;
    }

    return {
      subjectGroup: {
        id: row.subjectGroup.id,
        name: row.subjectGroup.name,
        status: row.subjectGroup.status,
        revision: row.subjectGroup.revision,
        createdAt: row.subjectGroup.createdAt.toISOString(),
        updatedAt: row.subjectGroup.updatedAt.toISOString(),
      },
      academicYear: row.academicYear,
      plan:
        row.plan === null
          ? null
          : {
              id: row.plan.id,
              subjectGroupId: row.plan.subjectGroupId,
              academicYear: row.plan.academicYear,
              status: row.plan.status,
              revision: row.plan.revision,
              createdAt: row.plan.createdAt.toISOString(),
              updatedAt: row.plan.updatedAt.toISOString(),
              finalizedAt: row.plan.finalizedAt?.toISOString() ?? null,
            },
    };
  }
}
