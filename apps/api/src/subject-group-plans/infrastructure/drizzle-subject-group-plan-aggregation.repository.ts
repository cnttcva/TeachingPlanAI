import type {
  EducationPlanStructuredContent,
  SubjectGroupPlanAggregationSource,
  SubjectGroupPlanConflictResolution,
} from '@teaching-plan-ai/contracts';
import { readSubjectGroupPlanAggregation } from '@teaching-plan-ai/database';
import { Injectable } from '@nestjs/common';

import type {
  ReadSubjectGroupPlanAggregationRecord,
  SubjectGroupPlanAggregationRepository,
  SubjectGroupPlanAggregationRepositoryResult,
} from '../application/subject-group-plan-aggregation.repository-port';
// eslint-disable-next-line @typescript-eslint/consistent-type-imports -- NestJS dependency injection requires the runtime class.
import { DatabaseService } from '../../infrastructure/database/database.service';

function toStructuredContent(
  content: EducationPlanStructuredContent,
): EducationPlanStructuredContent {
  return {
    schemaVersion: 'PL3/v1',
    distribution: content.distribution.map((item) => ({
      lessonName: item.lessonName,
      periods: item.periods,
      timing: item.timing,
      teachingEquipment: item.teachingEquipment,
      teachingLocation: item.teachingLocation,
    })),
    electiveTopics: content.electiveTopics.map((item) => ({
      topicName: item.topicName,
      periods: item.periods,
      timing: item.timing,
      teachingEquipment: item.teachingEquipment,
      teachingLocation: item.teachingLocation,
    })),
    otherDuties: [...content.otherDuties],
  };
}

function toSource(source: {
  readonly educationPlanId: string;
  readonly title: string;
  readonly subjectName: string;
  readonly gradeLevel: number;
  readonly sourceRevision: number;
  readonly sourceFinalizedAt: Date;
  readonly structuredContent: EducationPlanStructuredContent;
}): SubjectGroupPlanAggregationSource {
  return {
    educationPlanId: source.educationPlanId,
    title: source.title,
    subjectName: source.subjectName,
    gradeLevel: source.gradeLevel,
    sourceRevision: source.sourceRevision,
    sourceFinalizedAt: source.sourceFinalizedAt.toISOString(),
    structuredContent: toStructuredContent(source.structuredContent),
  };
}

function toResolution(row: {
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
export class DrizzleSubjectGroupPlanAggregationRepository implements SubjectGroupPlanAggregationRepository {
  constructor(private readonly databaseService: DatabaseService) {}

  async read(
    input: ReadSubjectGroupPlanAggregationRecord,
  ): Promise<SubjectGroupPlanAggregationRepositoryResult> {
    const result = await readSubjectGroupPlanAggregation(this.databaseService.database, input);

    if (result.status !== 'OK') {
      return result;
    }

    return {
      status: 'OK',
      subjectGroupPlanId: result.subjectGroupPlanId,
      academicYear: result.academicYear,
      planStatus: result.planStatus,
      sources: result.sources.map(toSource),
      resolutions: result.resolutions.map(toResolution),
    };
  }
}
