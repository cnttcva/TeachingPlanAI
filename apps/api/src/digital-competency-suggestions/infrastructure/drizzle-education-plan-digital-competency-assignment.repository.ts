import type {
  EducationPlanDigitalCompetencyAssignment,
  EducationPlanDigitalCompetencyAssignmentList,
} from '@teaching-plan-ai/contracts';
import {
  listActiveEducationPlanDigitalCompetencyAssignments,
  type EducationPlanDigitalCompetencyAssignmentRecord,
} from '@teaching-plan-ai/database';
import { Injectable } from '@nestjs/common';

import type {
  EducationPlanDigitalCompetencyAssignmentOwnerScope,
  EducationPlanDigitalCompetencyAssignmentRepository,
} from '../application/education-plan-digital-competency-assignment.repository-port';
// eslint-disable-next-line @typescript-eslint/consistent-type-imports -- NestJS dependency injection requires the runtime class.
import { DatabaseService } from '../../infrastructure/database/database.service';

function mapAssignment(
  row: EducationPlanDigitalCompetencyAssignmentRecord,
): EducationPlanDigitalCompetencyAssignment {
  return {
    id: row.id,
    educationPlanId: row.educationPlanId,
    planRevision: row.planRevision,
    target: {
      kind: 'PL3_DISTRIBUTION',
      distributionIndex: row.distributionIndex,
      lessonNameSnapshot: row.lessonNameSnapshot,
    },
    digitalCompetencyComponentId: row.digitalCompetencyComponentId,
    frameworkVersion: row.frameworkVersionSnapshot,
    gradeBand: row.gradeBand,
    proficiencyLevel: row.proficiencyLevel,
    componentCode: row.componentCodeSnapshot,
    componentName: row.componentNameSnapshot,
    origin: row.origin,
    state: row.state,
    subjectRequirementRefs: [...row.subjectRequirementRefs],
    sourceReviewId: row.sourceReviewId,
    sourceReviewRevision: row.sourceReviewRevision,
    integrationSuggestion: row.integrationSuggestion,
    learningActivity: row.learningActivity,
    studentDigitalAction: row.studentDigitalAction,
    productEvidence: row.productEvidence,
    assessmentSuggestion: row.assessmentSuggestion,
    rationale: row.rationale,
    safetyEthicsNote: row.safetyEthicsNote,
    revision: row.revision,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    removedAt: row.removedAt?.toISOString() ?? null,
  };
}

@Injectable()
export class DrizzleEducationPlanDigitalCompetencyAssignmentRepository
  implements EducationPlanDigitalCompetencyAssignmentRepository
{
  constructor(private readonly databaseService: DatabaseService) {}

  async listActiveOwnedAssignments(
    scope: EducationPlanDigitalCompetencyAssignmentOwnerScope,
  ): Promise<EducationPlanDigitalCompetencyAssignmentList | null> {
    const result = await listActiveEducationPlanDigitalCompetencyAssignments(
      this.databaseService.database,
      scope,
    );

    if (result === null) {
      return null;
    }

    return {
      educationPlanId: scope.educationPlanId,
      planRevision: result.planRevision,
      assignmentPlanRevision: result.assignmentPlanRevision,
      assignments: result.assignments.map(mapAssignment),
    };
  }
}
