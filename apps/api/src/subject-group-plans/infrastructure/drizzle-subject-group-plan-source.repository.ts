import type { SubjectGroupPl3SourceCandidate } from '@teaching-plan-ai/contracts';
import { listSubjectGroupPl3SourceCandidates } from '@teaching-plan-ai/database';
import { Injectable } from '@nestjs/common';

import type {
  SubjectGroupPlanSourceRepository,
  SubjectGroupPlanSourceScope,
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
}
