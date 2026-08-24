import type {
  CreateEducationPlanDigitalCompetencyAssignmentRequest,
  EducationPlanDigitalCompetencyAssignment,
  EducationPlanDigitalCompetencyAssignmentList,
  RemoveEducationPlanDigitalCompetencyAssignmentRequest,
  UpdateEducationPlanDigitalCompetencyAssignmentRequest,
} from '@teaching-plan-ai/contracts';
import {
  createManualEducationPlanDigitalCompetencyAssignment,
  listActiveEducationPlanDigitalCompetencyAssignments,
  listManualEducationPlanDigitalCompetencyAssignmentOptions,
  readEducationPlanById,
  removeEducationPlanDigitalCompetencyAssignment,
  updateEducationPlanDigitalCompetencyAssignment,
  type EducationPlanDigitalCompetencyAssignmentRecord,
} from '@teaching-plan-ai/database';
import { Injectable } from '@nestjs/common';

import type {
  EducationPlanDigitalCompetencyAssignmentCreateResult,
  EducationPlanDigitalCompetencyAssignmentMutationResult,
  EducationPlanDigitalCompetencyAssignmentOptionsResult,
  EducationPlanDigitalCompetencyAssignmentOwnerScope,
  EducationPlanDigitalCompetencyAssignmentRepository,
} from '../application/education-plan-digital-competency-assignment.repository-port';
// eslint-disable-next-line @typescript-eslint/consistent-type-imports -- NestJS dependency injection requires the runtime class.
import { DatabaseService } from '../../infrastructure/database/database.service';
import { matchSubjectGroupPlanPl1RequirementKnowledge } from '../../subject-group-plans/application/subject-group-plan-pl1-requirement-knowledge';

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

function targetMatchesPlan(
  plan: NonNullable<Awaited<ReturnType<typeof readEducationPlanById>>>,
  target: CreateEducationPlanDigitalCompetencyAssignmentRequest['target'],
): boolean {
  const row = plan.structuredContent?.distribution[target.distributionIndex];

  return (
    row !== undefined &&
    target.kind === 'PL3_DISTRIBUTION' &&
    row.lessonName === target.lessonNameSnapshot
  );
}

@Injectable()
export class DrizzleEducationPlanDigitalCompetencyAssignmentRepository implements EducationPlanDigitalCompetencyAssignmentRepository {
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

  async listManualOptions(
    scope: EducationPlanDigitalCompetencyAssignmentOwnerScope,
  ): Promise<EducationPlanDigitalCompetencyAssignmentOptionsResult> {
    const result = await listManualEducationPlanDigitalCompetencyAssignmentOptions(
      this.databaseService.database,
      scope,
    );

    if (result.kind !== 'OK') {
      return result;
    }

    return {
      kind: 'OK',
      value: {
        educationPlanId: result.educationPlanId,
        planRevision: result.planRevision,
        frameworkVersion: result.frameworkVersion,
        gradeBand: result.gradeBand,
        proficiencyLevel: result.proficiencyLevel,
        options: result.options.map((option) => ({ ...option })),
      },
    };
  }

  async createManualAssignment(
    scope: EducationPlanDigitalCompetencyAssignmentOwnerScope,
    request: CreateEducationPlanDigitalCompetencyAssignmentRequest,
    now: Date,
  ): Promise<EducationPlanDigitalCompetencyAssignmentCreateResult> {
    const plan = await readEducationPlanById(this.databaseService.database, {
      id: scope.educationPlanId,
      schoolUnitId: scope.schoolUnitId,
      ownerMembershipId: scope.ownerMembershipId,
    });

    if (plan === null) {
      return { kind: 'PLAN_NOT_FOUND' };
    }

    if (plan.status === 'FINALIZED') {
      return { kind: 'PLAN_FINALIZED' };
    }

    if (!targetMatchesPlan(plan, request.target)) {
      return { kind: 'TARGET_INVALID' };
    }

    const requirementMatch = matchSubjectGroupPlanPl1RequirementKnowledge({
      subjectName: plan.subjectName,
      gradeLevel: plan.gradeLevel,
      lessonName: request.target.lessonNameSnapshot,
    });

    const result = await createManualEducationPlanDigitalCompetencyAssignment(
      this.databaseService.database,
      {
        ...scope,
        expectedPlanRevision: plan.revision,
        target: request.target,
        digitalCompetencyComponentId: request.digitalCompetencyComponentId,
        subjectRequirementRefs:
          requirementMatch.status === 'MATCHED' ? [...requirementMatch.card.requirementRefs] : [],
        integrationSuggestion: request.integrationSuggestion,
        learningActivity: request.learningActivity,
        studentDigitalAction: request.studentDigitalAction,
        productEvidence: request.productEvidence,
        assessmentSuggestion: request.assessmentSuggestion,
        rationale: request.rationale,
        safetyEthicsNote: request.safetyEthicsNote,
        actorMembershipId: scope.ownerMembershipId,
        now,
      },
    );

    if (result.kind !== 'OK') {
      return result;
    }

    return {
      kind: 'OK',
      value: mapAssignment(result.assignment),
    };
  }

  async updateAssignment(
    scope: EducationPlanDigitalCompetencyAssignmentOwnerScope,
    assignmentId: string,
    request: UpdateEducationPlanDigitalCompetencyAssignmentRequest,
    now: Date,
  ): Promise<EducationPlanDigitalCompetencyAssignmentMutationResult> {
    const result = await updateEducationPlanDigitalCompetencyAssignment(
      this.databaseService.database,
      {
        ...scope,
        assignmentId,
        expectedRevision: request.expectedRevision,
        integrationSuggestion: request.integrationSuggestion,
        learningActivity: request.learningActivity,
        studentDigitalAction: request.studentDigitalAction,
        productEvidence: request.productEvidence,
        assessmentSuggestion: request.assessmentSuggestion,
        rationale: request.rationale,
        safetyEthicsNote: request.safetyEthicsNote,
        actorMembershipId: scope.ownerMembershipId,
        now,
      },
    );

    if (result.kind !== 'OK') {
      return result;
    }

    return {
      kind: 'OK',
      value: mapAssignment(result.assignment),
    };
  }

  async removeAssignment(
    scope: EducationPlanDigitalCompetencyAssignmentOwnerScope,
    assignmentId: string,
    request: RemoveEducationPlanDigitalCompetencyAssignmentRequest,
    now: Date,
  ): Promise<EducationPlanDigitalCompetencyAssignmentMutationResult> {
    const result = await removeEducationPlanDigitalCompetencyAssignment(
      this.databaseService.database,
      {
        ...scope,
        assignmentId,
        expectedRevision: request.expectedRevision,
        actorMembershipId: scope.ownerMembershipId,
        now,
      },
    );

    if (result.kind !== 'OK') {
      return result;
    }

    return {
      kind: 'OK',
      value: mapAssignment(result.assignment),
    };
  }
}
