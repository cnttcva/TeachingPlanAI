import type { SubjectGroupPlanConflictResolution } from '@teaching-plan-ai/contracts';
import { resolveSubjectGroupPlanConflict } from '@teaching-plan-ai/database';
import { Injectable } from '@nestjs/common';

import type {
  ResolveSubjectGroupPlanConflictRecord,
  SubjectGroupPlanResolutionRepository,
  SubjectGroupPlanResolutionRepositoryResult,
} from '../application/subject-group-plan-resolution.repository-port';
// eslint-disable-next-line @typescript-eslint/consistent-type-imports -- NestJS dependency injection requires the runtime class.
import { DatabaseService } from '../../infrastructure/database/database.service';

function toContract(row: {
  readonly subjectGroupPlanId: string;
  readonly subjectName: string;
  readonly gradeLevel: number;
  readonly selectedEducationPlanId: string;
  readonly selectedSourceRevision: number;
  readonly selectedSourceFinalizedAt: Date;
  readonly resolvedAt: Date;
  readonly revision: number;
}): SubjectGroupPlanConflictResolution {
  return {
    subjectGroupPlanId: row.subjectGroupPlanId,
    subjectName: row.subjectName,
    gradeLevel: row.gradeLevel,
    selectedEducationPlanId: row.selectedEducationPlanId,
    selectedSourceRevision: row.selectedSourceRevision,
    selectedSourceFinalizedAt: row.selectedSourceFinalizedAt.toISOString(),
    resolvedAt: row.resolvedAt.toISOString(),
    revision: row.revision,
  };
}

@Injectable()
export class DrizzleSubjectGroupPlanResolutionRepository implements SubjectGroupPlanResolutionRepository {
  constructor(private readonly databaseService: DatabaseService) {}

  async resolve(
    input: ResolveSubjectGroupPlanConflictRecord,
  ): Promise<SubjectGroupPlanResolutionRepositoryResult> {
    const result = await resolveSubjectGroupPlanConflict(this.databaseService.database, input);

    if (result.status !== 'RESOLVED') {
      return result;
    }

    return {
      status: 'RESOLVED',
      resolution: toContract(result.resolution),
    };
  }
}
