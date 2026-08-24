import type {
  EducationPlanDetail,
  EducationPlanDigitalCompetencyComponentCandidate,
  EducationPlanPedagogicalReviewRun,
  EducationPlanPedagogicalSuggestion,
  EducationPlanPedagogicalSuggestionReview,
  UpdateEducationPlanPedagogicalSuggestionReviewRequest,
} from '@teaching-plan-ai/contracts';
import {
  decideEducationPlanPedagogicalSuggestionReview,
  editEducationPlanPedagogicalSuggestionReview,
  finalizeEducationPlanWithPedagogicalReview,
  persistEducationPlanPedagogicalReviewRun,
  readEducationPlanById,
  readLatestEducationPlanPedagogicalReview,
  type DatabaseEducationPlanPedagogicalReview,
  type EducationPlan as DatabaseEducationPlan,
} from '@teaching-plan-ai/database';
import { Injectable } from '@nestjs/common';

import type {
  EducationPlanPedagogicalReviewRepository,
  EducationPlanPedagogicalReviewRepositoryFinalizeResult,
  EducationPlanPedagogicalReviewRepositoryRunResult,
  EducationPlanPedagogicalReviewScope,
  PersistEducationPlanPedagogicalReviewInput,
  ReadEducationPlanPedagogicalReviewGenerationContextResult,
} from '../application/pedagogical-review.repository-port';
// eslint-disable-next-line @typescript-eslint/consistent-type-imports -- NestJS dependency injection requires the runtime class.
import { DatabaseService } from '../../infrastructure/database/database.service';

export const digitalCompetencyReviewProvenanceKey = '__tpaiDigitalCompetencyProvenance';

const digitalCompetencyReviewProvenanceVersion = 'DIGITAL_COMPETENCY_OPPORTUNITY_V1';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function encodeDigitalCompetencyReviewCandidate(
  suggestion: EducationPlanPedagogicalSuggestion,
): Record<string, unknown> {
  if (
    suggestion.digitalCompetencyComponentId === undefined ||
    suggestion.digitalCompetencyComponentId.trim().length === 0 ||
    suggestion.subjectRequirementRefs === undefined ||
    suggestion.subjectRequirementRefs.length === 0 ||
    suggestion.subjectRequirementRefs.some((value) => value.trim().length === 0)
  ) {
    throw new Error(
      'Generated Digital Competency review suggestion is missing deterministic provenance.',
    );
  }

  return {
    ...(suggestion.candidate as unknown as Record<string, unknown>),
    [digitalCompetencyReviewProvenanceKey]: {
      version: digitalCompetencyReviewProvenanceVersion,
      digitalCompetencyComponentId: suggestion.digitalCompetencyComponentId,
      subjectRequirementRefs: [...suggestion.subjectRequirementRefs],
    },
  };
}

export function decodeDigitalCompetencyReviewCandidate(
  value: unknown,
): EducationPlanDigitalCompetencyComponentCandidate {
  if (!isRecord(value)) {
    return value as EducationPlanDigitalCompetencyComponentCandidate;
  }

  const provenance = value[digitalCompetencyReviewProvenanceKey];

  if (!isRecord(provenance) || provenance['version'] !== digitalCompetencyReviewProvenanceVersion) {
    return value as unknown as EducationPlanDigitalCompetencyComponentCandidate;
  }

  const candidate = { ...value };
  delete candidate[digitalCompetencyReviewProvenanceKey];

  return candidate as unknown as EducationPlanDigitalCompetencyComponentCandidate;
}

function toReviewContract(
  row: DatabaseEducationPlanPedagogicalReview['suggestions'][number],
): EducationPlanPedagogicalSuggestionReview {
  return {
    id: row.id,
    candidate: decodeDigitalCompetencyReviewCandidate(row.candidate),
    suggestedTarget: row.target,
    target: row.target,
    integrationSuggestion: row.integrationSuggestion,
    learningActivity: row.learningActivity,
    studentDigitalAction: row.studentDigitalAction,
    productEvidence: row.productEvidence,
    assessmentSuggestion: row.assessmentSuggestion,
    rationale: row.rationale,
    decision: row.decision,
    revision: row.revision,
    decidedAt: row.decidedAt?.toISOString() ?? null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function toRunContract(
  value: DatabaseEducationPlanPedagogicalReview,
): EducationPlanPedagogicalReviewRun {
  if (
    value.run.integrationKind !== 'DIGITAL_COMPETENCY' ||
    value.run.frameworkVersion !== '1.0' ||
    (value.run.gradeBand !== '6-7' && value.run.gradeBand !== '8-9') ||
    (value.run.proficiencyLevel !== 'TC1' && value.run.proficiencyLevel !== 'TC2')
  ) {
    throw new Error('Digital Competency pedagogical review run has invalid domain metadata.');
  }

  return {
    id: value.run.id,
    planRevision: value.run.planRevision,
    status: value.run.resultStatus,
    frameworkVersion: '1.0',
    gradeBand: value.run.gradeBand,
    proficiencyLevel: value.run.proficiencyLevel,
    mappingRules: value.run.mappingRules,
    createdAt: value.run.createdAt.toISOString(),
    suggestions: value.suggestions.map(toReviewContract),
  };
}

function toPlanDetail(row: DatabaseEducationPlan): EducationPlanDetail {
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
    contentText: row.contentText,
    conditions: row.conditions,
    subjectGroupName: row.subjectGroupName,
    signingPlace: row.signingPlace,
    signingDate: row.signingDate,
  };
}

@Injectable()
export class DrizzlePedagogicalReviewRepository implements EducationPlanPedagogicalReviewRepository {
  constructor(private readonly databaseService: DatabaseService) {}

  async readGenerationContext(
    scope: EducationPlanPedagogicalReviewScope,
  ): Promise<ReadEducationPlanPedagogicalReviewGenerationContextResult> {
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

    if (
      plan.contentText === null ||
      plan.contentText.trim().length === 0 ||
      plan.conditions === null
    ) {
      return { kind: 'INPUT_INCOMPLETE' };
    }

    return {
      kind: 'OK',
      value: {
        planRevision: plan.revision,
        subjectName: plan.subjectName,
        gradeLevel: plan.gradeLevel,
        contentText: plan.contentText,
        conditions: plan.conditions,
        distributionTargets:
          plan.structuredContent?.distribution.flatMap((item, distributionIndex) =>
            item.lessonName.trim().length === 0
              ? []
              : [
                  {
                    kind: 'PL3_DISTRIBUTION' as const,
                    distributionIndex,
                    lessonNameSnapshot: item.lessonName,
                  },
                ],
          ) ?? [],
      },
    };
  }

  async persistGeneratedRun(
    input: PersistEducationPlanPedagogicalReviewInput,
  ): Promise<EducationPlanPedagogicalReviewRepositoryRunResult> {
    const result = await persistEducationPlanPedagogicalReviewRun(this.databaseService.database, {
      scope: { ...input.scope, integrationKind: 'DIGITAL_COMPETENCY' },
      expectedPlan: input.expectedPlan,
      resultStatus: input.result.status,
      frameworkVersion: input.result.frameworkVersion,
      gradeBand: input.result.gradeBand,
      proficiencyLevel: input.result.proficiencyLevel,
      mappingRules: input.result.mappingRules,
      suggestions: input.result.suggestions.map((suggestion) => ({
        candidate: encodeDigitalCompetencyReviewCandidate(suggestion),
        target: suggestion.suggestedTarget,
        integrationSuggestion: suggestion.integrationSuggestion,
        learningActivity: suggestion.learningActivity,
        studentDigitalAction: suggestion.studentDigitalAction,
        studentAction: suggestion.studentDigitalAction,
        safetyEthicsNote: null,
        productEvidence: suggestion.productEvidence,
        assessmentSuggestion: suggestion.assessmentSuggestion,
        rationale: suggestion.rationale,
      })),
      createdAt: input.createdAt,
    });

    if (result.kind !== 'OK') {
      return result;
    }

    return { kind: 'OK', value: toRunContract(result.value) };
  }

  async readLatest(
    scope: EducationPlanPedagogicalReviewScope,
  ): Promise<EducationPlanPedagogicalReviewRepositoryRunResult> {
    const result = await readLatestEducationPlanPedagogicalReview(this.databaseService.database, {
      ...scope,
      integrationKind: 'DIGITAL_COMPETENCY',
    });

    if (result.kind !== 'OK') {
      return result;
    }

    return { kind: 'OK', value: toRunContract(result.value) };
  }

  async updateReview(
    scope: EducationPlanPedagogicalReviewScope,
    reviewId: string,
    request: UpdateEducationPlanPedagogicalSuggestionReviewRequest,
    now: Date,
  ): Promise<EducationPlanPedagogicalReviewRepositoryRunResult> {
    const result =
      request.action === 'EDIT'
        ? await editEducationPlanPedagogicalSuggestionReview(this.databaseService.database, {
            ...scope,
            integrationKind: 'DIGITAL_COMPETENCY',
            reviewId,
            integrationSuggestion: request.integrationSuggestion,
            learningActivity: request.learningActivity,
            studentDigitalAction: request.studentDigitalAction,
            studentAction: request.studentDigitalAction,
            safetyEthicsNote: null,
            target: request.target,
            productEvidence: request.productEvidence,
            assessmentSuggestion: request.assessmentSuggestion,
            rationale: request.rationale,
            updatedAt: now,
          })
        : await decideEducationPlanPedagogicalSuggestionReview(this.databaseService.database, {
            ...scope,
            integrationKind: 'DIGITAL_COMPETENCY',
            reviewId,
            decision: request.action === 'ACCEPT' ? 'ACCEPTED' : 'REJECTED',
            target: request.action === 'ACCEPT' ? request.target : null,
            decidedAt: now,
          });

    if (result.kind !== 'OK') {
      return result;
    }

    return { kind: 'OK', value: toRunContract(result.value) };
  }

  async finalize(
    scope: EducationPlanPedagogicalReviewScope,
    now: Date,
  ): Promise<EducationPlanPedagogicalReviewRepositoryFinalizeResult> {
    const result = await finalizeEducationPlanWithPedagogicalReview(this.databaseService.database, {
      ...scope,
      integrationKind: 'DIGITAL_COMPETENCY',
      finalizedAt: now,
    });

    if (result.kind !== 'OK') {
      return result;
    }

    return { kind: 'OK', value: toPlanDetail(result.value) };
  }
}
