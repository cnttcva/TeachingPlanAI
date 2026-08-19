import type {
  EducationPlanAiEducationCandidate,
  EducationPlanAiEducationOpportunity,
  EducationPlanAiEducationOpportunityResult,
  EducationPlanAiEducationReviewRun,
  EducationPlanAiEducationSuggestionReview,
  EducationPlanPedagogicalReviewTarget,
  GenerateEducationPlanAiEducationSuggestionsRequest,
  UpdateEducationPlanAiEducationSuggestionReviewRequest,
} from '@teaching-plan-ai/contracts';
import {
  decideEducationPlanPedagogicalSuggestionReview,
  editEducationPlanPedagogicalSuggestionReview,
  persistEducationPlanPedagogicalReviewRun,
  readEducationPlanById,
  readLatestEducationPlanPedagogicalReview,
  type DatabaseEducationPlanPedagogicalReview,
} from '@teaching-plan-ai/database';
import { Injectable } from '@nestjs/common';

import type { AuthenticatedPrincipal } from '../../authentication/application/authenticated-principal';
// eslint-disable-next-line @typescript-eslint/consistent-type-imports -- NestJS dependency injection requires runtime class.
import { DatabaseService } from '../../infrastructure/database/database.service';
import {
  findSubjectGroupPlanPl1RequirementReference,
  matchSubjectGroupPlanPl1RequirementKnowledge,
} from '../../subject-group-plans/application/subject-group-plan-pl1-requirement-knowledge';
import {
  aiEducationFrameworkVersion,
  aiEducationIntegrationMappingRules,
  findMappedAiEducationRequirement,
  getAiEducationActivityPattern,
  getAiEducationEvidencePattern,
  validateAiEducationKnowledge,
} from './ai-education-knowledge';

type UnknownRecord = Record<string, unknown>;

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const maximumConfirmedOpportunities = 100;
const maximumPedagogicalTextLength = 4_000;

export class EducationPlanAiEducationNotFoundError extends Error {
  constructor() {
    super('Education Plan was not found.');
    this.name = 'EducationPlanAiEducationNotFoundError';
  }
}

export class EducationPlanAiEducationFinalizedError extends Error {
  constructor() {
    super('Education Plan is already finalized.');
    this.name = 'EducationPlanAiEducationFinalizedError';
  }
}

export class EducationPlanAiEducationValidationError extends Error {
  constructor() {
    super('AI Education integration request is invalid.');
    this.name = 'EducationPlanAiEducationValidationError';
  }
}

export class EducationPlanAiEducationReviewNotFoundError extends Error {
  constructor() {
    super('AI Education review was not found.');
    this.name = 'EducationPlanAiEducationReviewNotFoundError';
  }
}

export class EducationPlanAiEducationReviewStaleError extends Error {
  constructor() {
    super('AI Education review is stale.');
    this.name = 'EducationPlanAiEducationReviewStaleError';
  }
}

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readPedagogicalText(record: UnknownRecord, key: string): string {
  const value = record[key];

  if (typeof value !== 'string') {
    throw new EducationPlanAiEducationValidationError();
  }

  const normalized = value.trim();

  if (normalized.length === 0 || value.length > maximumPedagogicalTextLength) {
    throw new EducationPlanAiEducationValidationError();
  }

  return normalized;
}

function parseTarget(value: unknown): EducationPlanPedagogicalReviewTarget {
  if (!isRecord(value)) {
    throw new EducationPlanAiEducationValidationError();
  }

  const expectedKeys = ['distributionIndex', 'kind', 'lessonNameSnapshot'].sort();
  const actualKeys = Object.keys(value).sort();

  if (
    actualKeys.length !== expectedKeys.length ||
    actualKeys.some((key, index) => key !== expectedKeys[index]) ||
    value['kind'] !== 'PL3_DISTRIBUTION' ||
    typeof value['distributionIndex'] !== 'number' ||
    !Number.isSafeInteger(value['distributionIndex']) ||
    value['distributionIndex'] < 0 ||
    typeof value['lessonNameSnapshot'] !== 'string' ||
    value['lessonNameSnapshot'].trim().length === 0 ||
    value['lessonNameSnapshot'].length > 500
  ) {
    throw new EducationPlanAiEducationValidationError();
  }

  return {
    kind: 'PL3_DISTRIBUTION',
    distributionIndex: value['distributionIndex'],
    lessonNameSnapshot: value['lessonNameSnapshot'],
  };
}

function parseGenerateRequest(value: unknown): GenerateEducationPlanAiEducationSuggestionsRequest {
  if (!isRecord(value)) {
    throw new EducationPlanAiEducationValidationError();
  }

  const keys = Object.keys(value);
  const confirmations = value['confirmedOpportunities'];

  if (keys.length !== 1 || keys[0] !== 'confirmedOpportunities' || !Array.isArray(confirmations)) {
    throw new EducationPlanAiEducationValidationError();
  }

  if (confirmations.length < 1 || confirmations.length > maximumConfirmedOpportunities) {
    throw new EducationPlanAiEducationValidationError();
  }

  return {
    confirmedOpportunities: confirmations.map((confirmation) => {
      if (!isRecord(confirmation)) {
        throw new EducationPlanAiEducationValidationError();
      }

      const confirmationKeys = Object.keys(confirmation).sort();

      if (
        confirmationKeys.length !== 2 ||
        confirmationKeys[0] !== 'mappingRuleId' ||
        confirmationKeys[1] !== 'target' ||
        typeof confirmation['mappingRuleId'] !== 'string' ||
        !/^AI-MAP-[0-9]{3}$/.test(confirmation['mappingRuleId'])
      ) {
        throw new EducationPlanAiEducationValidationError();
      }

      return {
        mappingRuleId: confirmation['mappingRuleId'],
        target: parseTarget(confirmation['target']),
      };
    }),
  };
}

function parseUpdateRequest(value: unknown): UpdateEducationPlanAiEducationSuggestionReviewRequest {
  if (!isRecord(value) || typeof value['action'] !== 'string') {
    throw new EducationPlanAiEducationValidationError();
  }

  if (value['action'] === 'ACCEPT' || value['action'] === 'REJECT') {
    if (Object.keys(value).length !== 1) {
      throw new EducationPlanAiEducationValidationError();
    }

    return { action: value['action'] };
  }

  if (value['action'] !== 'EDIT') {
    throw new EducationPlanAiEducationValidationError();
  }

  const expectedKeys = [
    'action',
    'integrationSuggestion',
    'learningActivity',
    'studentAction',
    'productEvidence',
    'assessmentSuggestion',
    'rationale',
    'safetyEthicsNote',
  ].sort();
  const actualKeys = Object.keys(value).sort();

  if (
    actualKeys.length !== expectedKeys.length ||
    actualKeys.some((key, index) => key !== expectedKeys[index])
  ) {
    throw new EducationPlanAiEducationValidationError();
  }

  return {
    action: 'EDIT',
    integrationSuggestion: readPedagogicalText(value, 'integrationSuggestion'),
    learningActivity: readPedagogicalText(value, 'learningActivity'),
    studentAction: readPedagogicalText(value, 'studentAction'),
    productEvidence: readPedagogicalText(value, 'productEvidence'),
    assessmentSuggestion: readPedagogicalText(value, 'assessmentSuggestion'),
    rationale: readPedagogicalText(value, 'rationale'),
    safetyEthicsNote: readPedagogicalText(value, 'safetyEthicsNote'),
  };
}

function priorityWeight(priority: EducationPlanAiEducationOpportunity['priority']): number {
  return priority === 'PRIMARY' ? 0 : 1;
}

function opportunityKey(opportunity: EducationPlanAiEducationOpportunity): string {
  return `${opportunity.mappingRuleId}:${opportunity.target.distributionIndex}:${opportunity.target.lessonNameSnapshot}`;
}

function buildOpportunities(input: {
  readonly subjectName: string;
  readonly gradeLevel: number;
  readonly planRevision: number;
  readonly distribution: readonly { readonly lessonName: string }[];
}): EducationPlanAiEducationOpportunityResult {
  if (input.gradeLevel < 6 || input.gradeLevel > 9) {
    return {
      status: 'INSUFFICIENT_BASIS',
      frameworkVersion: aiEducationFrameworkVersion,
      planRevision: input.planRevision,
      opportunities: [],
      reason: 'SUBJECT_GRADE_UNSUPPORTED',
    };
  }

  const opportunities: EducationPlanAiEducationOpportunity[] = [];
  const seenLogicalOpportunities = new Set<string>();

  for (const [distributionIndex, item] of input.distribution.entries()) {
    const match = matchSubjectGroupPlanPl1RequirementKnowledge({
      subjectName: input.subjectName,
      gradeLevel: input.gradeLevel,
      lessonName: item.lessonName,
    });

    if (match.status !== 'MATCHED') {
      continue;
    }

    const cardRefs = new Set(match.card.requirementRefs);

    for (const rule of aiEducationIntegrationMappingRules) {
      if (!cardRefs.has(rule.subjectRequirementRef)) {
        continue;
      }

      const subjectRequirement = findSubjectGroupPlanPl1RequirementReference(
        rule.subjectRequirementRef,
      );
      const aiRequirement = findMappedAiEducationRequirement(rule.aiRequirementCode);

      if (
        subjectRequirement === null ||
        aiRequirement === null ||
        subjectRequirement.subjectName !== input.subjectName ||
        subjectRequirement.gradeLevel !== input.gradeLevel ||
        aiRequirement.gradeLevel !== input.gradeLevel
      ) {
        continue;
      }

      // A single curriculum lesson can be split across multiple PL III rows
      // (for example around a periodic assessment). Expose one opportunity for
      // the same exact lesson name + mapping rule and keep the earliest row as
      // the deterministic target. Distinct lesson names remain independent.
      const logicalOpportunityKey = `${rule.ruleId}:${item.lessonName.trim()}`;
      if (seenLogicalOpportunities.has(logicalOpportunityKey)) {
        continue;
      }
      seenLogicalOpportunities.add(logicalOpportunityKey);

      opportunities.push({
        mappingRuleId: rule.ruleId,
        relationType: rule.relationType,
        priority: rule.priority,
        target: {
          kind: 'PL3_DISTRIBUTION',
          distributionIndex,
          lessonNameSnapshot: item.lessonName,
        },
        subjectRequirementRef: rule.subjectRequirementRef,
        subjectRequirementText: subjectRequirement.requirementText,
        aiRequirement,
        requiresContextConfirmation: true,
        activityPattern: getAiEducationActivityPattern(rule.aiRequirementCode),
        evidencePattern: getAiEducationEvidencePattern(rule.aiRequirementCode),
      });
    }
  }

  if (opportunities.length === 0) {
    return {
      status: 'NO_RELEVANT_OPPORTUNITY',
      frameworkVersion: aiEducationFrameworkVersion,
      planRevision: input.planRevision,
      opportunities: [],
    };
  }

  opportunities.sort((left, right) => {
    const targetOrder = left.target.distributionIndex - right.target.distributionIndex;
    if (targetOrder !== 0) return targetOrder;

    const priorityOrder = priorityWeight(left.priority) - priorityWeight(right.priority);
    if (priorityOrder !== 0) return priorityOrder;

    return left.mappingRuleId.localeCompare(right.mappingRuleId);
  });

  return {
    status: 'CANDIDATES_FOUND',
    frameworkVersion: aiEducationFrameworkVersion,
    planRevision: input.planRevision,
    opportunities,
  };
}

function toAiCandidate(opportunity: EducationPlanAiEducationOpportunity): EducationPlanAiEducationCandidate {
  return {
    kind: 'AI_EDUCATION',
    frameworkVersion: aiEducationFrameworkVersion,
    requirementId: `AI-2422-${opportunity.aiRequirement.requirementCode}`,
    requirementCode: opportunity.aiRequirement.requirementCode,
    requirementText: opportunity.aiRequirement.requirementText,
    componentCode: opportunity.aiRequirement.componentCode,
    componentName: opportunity.aiRequirement.componentName,
    gradeLevel: opportunity.aiRequirement.gradeLevel,
    sourceReference: opportunity.aiRequirement.sourceReference,
    sourcePageFrom: opportunity.aiRequirement.sourcePageFrom,
    sourcePageTo: opportunity.aiRequirement.sourcePageTo,
    basis: {
      subjectRequirementRefs: [opportunity.subjectRequirementRef],
      contentAnchors: [opportunity.target.lessonNameSnapshot],
      activityAnchors: ['TEACHER_CONFIRMED_AI_CONTEXT'],
      ruleIds: [opportunity.mappingRuleId],
    },
  };
}

function buildSuggestion(opportunity: EducationPlanAiEducationOpportunity) {
  const candidate = toAiCandidate(opportunity);
  const safetyEthicsNote =
    'Không yêu cầu học sinh cung cấp dữ liệu cá nhân cho AI; không bắt buộc tài khoản cá nhân, dịch vụ trả phí hoặc nền tảng cụ thể; cần có phương án minh hoạ/ngoại tuyến khi điều kiện thiết bị hoặc Internet không bảo đảm.';

  return {
    candidate,
    target: opportunity.target,
    integrationSuggestion: `Củng cố ${candidate.requirementCode} — ${candidate.componentName} trong chính nhiệm vụ môn học; không thay đổi hoặc nâng thêm yêu cầu cần đạt của môn học.`,
    learningActivity: opportunity.activityPattern,
    studentAction: opportunity.activityPattern,
    productEvidence: opportunity.evidencePattern,
    assessmentSuggestion:
      'Quan sát quá trình và nhận xét minh chứng học tập; không tạo đầu điểm hoặc bài kiểm tra AI riêng.',
    rationale:
      'Địa chỉ tích hợp đã được xác định bằng mapping rule được duyệt từ YCCD môn học sang YCCD giáo dục AI; giáo viên đã xác nhận bối cảnh AI thực tế của bài.',
    safetyEthicsNote,
  } as const;
}

function readAiCandidate(value: unknown): EducationPlanAiEducationCandidate {
  if (
    !isRecord(value) ||
    value['kind'] !== 'AI_EDUCATION' ||
    value['frameworkVersion'] !== aiEducationFrameworkVersion ||
    !isRecord(value['basis'])
  ) {
    throw new EducationPlanAiEducationValidationError();
  }

  const code = typeof value['requirementCode'] === 'string' ? value['requirementCode'] : '';
  const canonical = findMappedAiEducationRequirement(code);
  const basis = value['basis'];

  if (
    canonical === null ||
    value['requirementId'] !== `AI-2422-${canonical.requirementCode}` ||
    value['requirementText'] !== canonical.requirementText ||
    value['componentCode'] !== canonical.componentCode ||
    value['componentName'] !== canonical.componentName ||
    value['gradeLevel'] !== canonical.gradeLevel ||
    value['sourceReference'] !== canonical.sourceReference ||
    value['sourcePageFrom'] !== canonical.sourcePageFrom ||
    value['sourcePageTo'] !== canonical.sourcePageTo ||
    !Array.isArray(basis['subjectRequirementRefs']) ||
    !basis['subjectRequirementRefs'].every((item) => typeof item === 'string') ||
    !Array.isArray(basis['contentAnchors']) ||
    !basis['contentAnchors'].every((item) => typeof item === 'string') ||
    !Array.isArray(basis['activityAnchors']) ||
    !basis['activityAnchors'].every((item) => typeof item === 'string') ||
    !Array.isArray(basis['ruleIds']) ||
    !basis['ruleIds'].every((item) => typeof item === 'string')
  ) {
    throw new EducationPlanAiEducationValidationError();
  }

  return value as unknown as EducationPlanAiEducationCandidate;
}

function toReviewContract(
  row: DatabaseEducationPlanPedagogicalReview['suggestions'][number],
): EducationPlanAiEducationSuggestionReview {
  if (
    (row.target === null && row.decision !== 'REJECTED') ||
    row.studentAction.trim().length === 0 ||
    row.safetyEthicsNote === null
  ) {
    throw new EducationPlanAiEducationValidationError();
  }

  return {
    id: row.id,
    candidate: readAiCandidate(row.candidate),
    target: row.target,
    integrationSuggestion: row.integrationSuggestion,
    learningActivity: row.learningActivity,
    studentAction: row.studentAction,
    productEvidence: row.productEvidence,
    assessmentSuggestion: row.assessmentSuggestion,
    rationale: row.rationale,
    safetyEthicsNote: row.safetyEthicsNote,
    decision: row.decision,
    revision: row.revision,
    decidedAt: row.decidedAt?.toISOString() ?? null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function toRunContract(value: DatabaseEducationPlanPedagogicalReview): EducationPlanAiEducationReviewRun {
  if (
    value.run.integrationKind !== 'AI_EDUCATION' ||
    value.run.frameworkVersion !== aiEducationFrameworkVersion ||
    value.run.resultStatus !== 'SUGGESTIONS_GENERATED' ||
    value.run.gradeBand !== null ||
    value.run.proficiencyLevel !== null
  ) {
    throw new EducationPlanAiEducationValidationError();
  }

  return {
    id: value.run.id,
    integrationKind: 'AI_EDUCATION',
    planRevision: value.run.planRevision,
    status: 'SUGGESTIONS_GENERATED',
    frameworkVersion: aiEducationFrameworkVersion,
    mappingRules: value.run.mappingRules,
    createdAt: value.run.createdAt.toISOString(),
    suggestions: value.suggestions.map(toReviewContract),
  };
}

@Injectable()
export class EducationPlanAiEducationService {
  constructor(private readonly databaseService: DatabaseService) {
    validateAiEducationKnowledge();
  }

  private buildScope(principal: AuthenticatedPrincipal, educationPlanId: string) {
    if (!uuidPattern.test(educationPlanId)) {
      throw new EducationPlanAiEducationNotFoundError();
    }

    return {
      educationPlanId,
      schoolUnitId: principal.schoolUnitId,
      ownerMembershipId: principal.schoolUnitMembershipId,
      integrationKind: 'AI_EDUCATION' as const,
    };
  }

  async getOpportunities(
    principal: AuthenticatedPrincipal,
    educationPlanId: string,
  ): Promise<EducationPlanAiEducationOpportunityResult> {
    const scope = this.buildScope(principal, educationPlanId);
    const plan = await readEducationPlanById(this.databaseService.database, {
      id: scope.educationPlanId,
      schoolUnitId: scope.schoolUnitId,
      ownerMembershipId: scope.ownerMembershipId,
    });

    if (plan === null) {
      throw new EducationPlanAiEducationNotFoundError();
    }

    if (plan.gradeLevel < 6 || plan.gradeLevel > 9) {
      return {
        status: 'INSUFFICIENT_BASIS',
        frameworkVersion: aiEducationFrameworkVersion,
        planRevision: plan.revision,
        opportunities: [],
        reason: 'SUBJECT_GRADE_UNSUPPORTED',
      };
    }

    if (plan.structuredContent === null) {
      return {
        status: 'INSUFFICIENT_BASIS',
        frameworkVersion: aiEducationFrameworkVersion,
        planRevision: plan.revision,
        opportunities: [],
        reason: 'STRUCTURED_CONTENT_REQUIRED',
      };
    }

    if (plan.conditions === null) {
      return {
        status: 'INSUFFICIENT_BASIS',
        frameworkVersion: aiEducationFrameworkVersion,
        planRevision: plan.revision,
        opportunities: [],
        reason: 'CONDITIONS_REQUIRED',
      };
    }

    return buildOpportunities({
      subjectName: plan.subjectName,
      gradeLevel: plan.gradeLevel,
      planRevision: plan.revision,
      distribution: plan.structuredContent.distribution,
    });
  }

  async generate(
    principal: AuthenticatedPrincipal,
    educationPlanId: string,
    request: unknown,
  ): Promise<EducationPlanAiEducationReviewRun> {
    const parsed = parseGenerateRequest(request);
    const scope = this.buildScope(principal, educationPlanId);
    const plan = await readEducationPlanById(this.databaseService.database, {
      id: scope.educationPlanId,
      schoolUnitId: scope.schoolUnitId,
      ownerMembershipId: scope.ownerMembershipId,
    });

    if (plan === null) {
      throw new EducationPlanAiEducationNotFoundError();
    }
    if (plan.status === 'FINALIZED') {
      throw new EducationPlanAiEducationFinalizedError();
    }
    if (plan.conditions === null || plan.structuredContent === null) {
      throw new EducationPlanAiEducationValidationError();
    }

    const result = buildOpportunities({
      subjectName: plan.subjectName,
      gradeLevel: plan.gradeLevel,
      planRevision: plan.revision,
      distribution: plan.structuredContent.distribution,
    });

    if (result.status !== 'CANDIDATES_FOUND') {
      throw new EducationPlanAiEducationValidationError();
    }

    const opportunityByKey = new Map(result.opportunities.map((item) => [opportunityKey(item), item]));
    const confirmed: EducationPlanAiEducationOpportunity[] = [];
    const seenKeys = new Set<string>();

    for (const confirmation of parsed.confirmedOpportunities) {
      const key = `${confirmation.mappingRuleId}:${confirmation.target.distributionIndex}:${confirmation.target.lessonNameSnapshot}`;
      const opportunity = opportunityByKey.get(key);

      if (opportunity === undefined || seenKeys.has(key)) {
        throw new EducationPlanAiEducationValidationError();
      }

      seenKeys.add(key);
      confirmed.push(opportunity);
    }

    confirmed.sort((left, right) => {
      const priorityOrder = priorityWeight(left.priority) - priorityWeight(right.priority);
      if (priorityOrder !== 0) return priorityOrder;
      const targetOrder = left.target.distributionIndex - right.target.distributionIndex;
      if (targetOrder !== 0) return targetOrder;
      return left.mappingRuleId.localeCompare(right.mappingRuleId);
    });

    const selected: EducationPlanAiEducationOpportunity[] = [];
    const selectedAiCodes = new Set<string>();
    const countByTarget = new Map<number, number>();

    for (const opportunity of confirmed) {
      const aiCode = opportunity.aiRequirement.requirementCode;
      const currentTargetCount = countByTarget.get(opportunity.target.distributionIndex) ?? 0;

      if (selectedAiCodes.has(aiCode) || currentTargetCount >= 2) {
        continue;
      }

      selected.push(opportunity);
      selectedAiCodes.add(aiCode);
      countByTarget.set(opportunity.target.distributionIndex, currentTargetCount + 1);
    }

    if (selected.length === 0) {
      throw new EducationPlanAiEducationValidationError();
    }

    const generated = selected.map(buildSuggestion);
    const now = new Date();
    const persisted = await persistEducationPlanPedagogicalReviewRun(this.databaseService.database, {
      scope,
      expectedPlan: {
        planRevision: plan.revision,
        subjectName: plan.subjectName,
        gradeLevel: plan.gradeLevel,
        conditions: plan.conditions,
      },
      resultStatus: 'SUGGESTIONS_GENERATED',
      frameworkVersion: aiEducationFrameworkVersion,
      gradeBand: null,
      proficiencyLevel: null,
      mappingRules: selected.map((item) => item.mappingRuleId),
      suggestions: generated.map((suggestion) => ({
        candidate: suggestion.candidate as unknown as Record<string, unknown>,
        target: suggestion.target,
        integrationSuggestion: suggestion.integrationSuggestion,
        learningActivity: suggestion.learningActivity,
        studentDigitalAction: suggestion.studentAction,
        studentAction: suggestion.studentAction,
        safetyEthicsNote: suggestion.safetyEthicsNote,
        productEvidence: suggestion.productEvidence,
        assessmentSuggestion: suggestion.assessmentSuggestion,
        rationale: suggestion.rationale,
      })),
      createdAt: now,
    });

    if (persisted.kind === 'PLAN_NOT_FOUND') {
      throw new EducationPlanAiEducationNotFoundError();
    }
    if (persisted.kind === 'PLAN_FINALIZED') {
      throw new EducationPlanAiEducationFinalizedError();
    }
    if (persisted.kind !== 'OK') {
      throw new EducationPlanAiEducationReviewStaleError();
    }

    return toRunContract(persisted.value);
  }

  async getLatest(
    principal: AuthenticatedPrincipal,
    educationPlanId: string,
  ): Promise<EducationPlanAiEducationReviewRun> {
    const result = await readLatestEducationPlanPedagogicalReview(
      this.databaseService.database,
      this.buildScope(principal, educationPlanId),
    );

    if (result.kind === 'PLAN_NOT_FOUND') {
      throw new EducationPlanAiEducationNotFoundError();
    }
    if (result.kind !== 'OK') {
      throw new EducationPlanAiEducationReviewNotFoundError();
    }

    return toRunContract(result.value);
  }

  async updateReview(
    principal: AuthenticatedPrincipal,
    educationPlanId: string,
    reviewId: string,
    request: unknown,
  ): Promise<EducationPlanAiEducationReviewRun> {
    if (!uuidPattern.test(reviewId)) {
      throw new EducationPlanAiEducationReviewNotFoundError();
    }

    const parsed = parseUpdateRequest(request);
    const scope = this.buildScope(principal, educationPlanId);
    const latest = await readLatestEducationPlanPedagogicalReview(this.databaseService.database, scope);

    if (latest.kind === 'PLAN_NOT_FOUND') {
      throw new EducationPlanAiEducationNotFoundError();
    }
    if (latest.kind !== 'OK') {
      throw new EducationPlanAiEducationReviewNotFoundError();
    }

    const current = latest.value.suggestions.find((item) => item.id === reviewId);

    if (current === undefined || current.target === null) {
      throw new EducationPlanAiEducationReviewNotFoundError();
    }

    const now = new Date();
    const result =
      parsed.action === 'EDIT'
        ? await editEducationPlanPedagogicalSuggestionReview(this.databaseService.database, {
            ...scope,
            reviewId,
            integrationSuggestion: parsed.integrationSuggestion,
            learningActivity: parsed.learningActivity,
            studentDigitalAction: parsed.studentAction,
            studentAction: parsed.studentAction,
            safetyEthicsNote: parsed.safetyEthicsNote,
            target: current.target,
            productEvidence: parsed.productEvidence,
            assessmentSuggestion: parsed.assessmentSuggestion,
            rationale: parsed.rationale,
            updatedAt: now,
          })
        : await decideEducationPlanPedagogicalSuggestionReview(this.databaseService.database, {
            ...scope,
            reviewId,
            decision: parsed.action === 'ACCEPT' ? 'ACCEPTED' : 'REJECTED',
            target: parsed.action === 'ACCEPT' ? current.target : null,
            decidedAt: now,
          });

    if (result.kind === 'PLAN_NOT_FOUND') {
      throw new EducationPlanAiEducationNotFoundError();
    }
    if (result.kind === 'PLAN_FINALIZED') {
      throw new EducationPlanAiEducationFinalizedError();
    }
    if (result.kind === 'REVIEW_NOT_FOUND') {
      throw new EducationPlanAiEducationReviewNotFoundError();
    }
    if (result.kind !== 'OK') {
      throw new EducationPlanAiEducationReviewStaleError();
    }

    return toRunContract(result.value);
  }
}

export { buildOpportunities as retrieveEducationPlanAiEducationOpportunities };
