import type {
  EducationPlanDigitalCompetencyComponentCandidate,
  EducationPlanDigitalCompetencyLessonOpportunity,
  EducationPlanDigitalCompetencyLessonOpportunityResult,
} from '@teaching-plan-ai/contracts';

import type { AuthenticatedPrincipal } from '../../authentication/application/authenticated-principal';
import { matchSubjectGroupPlanPl1RequirementKnowledge } from '../../subject-group-plans/application/subject-group-plan-pl1-requirement-knowledge';
import type {
  EducationPlanDigitalCompetencyLessonOpportunityRepository,
  EducationPlanDigitalCompetencyRequirementCandidate,
  EducationPlanDigitalCompetencyRequirementContext,
} from './education-plan-digital-competency-lesson-opportunity.repository-port';

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export class EducationPlanDigitalCompetencyLessonOpportunityNotFoundError extends Error {
  constructor() {
    super('Education Plan was not found.');
    this.name = 'EducationPlanDigitalCompetencyLessonOpportunityNotFoundError';
  }
}

export class EducationPlanDigitalCompetencyLessonOpportunityInputIncompleteError extends Error {
  constructor() {
    super('Education Plan distribution and real-world conditions are required.');
    this.name = 'EducationPlanDigitalCompetencyLessonOpportunityInputIncompleteError';
  }
}

export class EducationPlanDigitalCompetencyLessonOpportunityUnsupportedGradeError extends Error {
  constructor() {
    super('Digital Competency lesson opportunities support THCS grades 6 through 9.');
    this.name = 'EducationPlanDigitalCompetencyLessonOpportunityUnsupportedGradeError';
  }
}

export class EducationPlanDigitalCompetencyLessonOpportunityInvariantError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'EducationPlanDigitalCompetencyLessonOpportunityInvariantError';
  }
}

interface MatchedLesson {
  readonly distributionIndex: number;
  readonly lessonName: string;
  readonly logicalLessonKey: string;
  readonly requirementRefs: readonly string[];
}

interface MutableOpportunity {
  distributionIndex: number;
  lessonName: string;
  digitalCompetencyComponentId: string;
  subjectRequirementRefs: string[];
  candidate: EducationPlanDigitalCompetencyComponentCandidate;
}

function validatePlanId(id: string): string {
  if (!uuidPattern.test(id)) {
    throw new EducationPlanDigitalCompetencyLessonOpportunityNotFoundError();
  }
  return id;
}

function normalizeLogicalLessonName(value: string): string {
  return value.normalize('NFC').trim().replace(/\s+/gu, ' ').toLocaleLowerCase('vi-VN');
}

function mergeUniqueStrings(left: readonly string[], right: readonly string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];

  for (const value of [...left, ...right]) {
    if (!seen.has(value)) {
      seen.add(value);
      result.push(value);
    }
  }

  return result;
}

function assertCandidateIdentity(
  left: EducationPlanDigitalCompetencyComponentCandidate,
  right: EducationPlanDigitalCompetencyComponentCandidate,
): void {
  if (
    left.domainCode !== right.domainCode ||
    left.domainName !== right.domainName ||
    left.componentCode !== right.componentCode ||
    left.componentName !== right.componentName ||
    left.sourceReference !== right.sourceReference
  ) {
    throw new EducationPlanDigitalCompetencyLessonOpportunityInvariantError(
      'Canonical Digital Competency component identity changed while merging requirement evidence.',
    );
  }
}

function mergeCandidateEvidence(
  left: EducationPlanDigitalCompetencyComponentCandidate,
  right: EducationPlanDigitalCompetencyComponentCandidate,
): EducationPlanDigitalCompetencyComponentCandidate {
  assertCandidateIdentity(left, right);

  return {
    ...left,
    score: Math.max(left.score, right.score),
    matchedKeywords: mergeUniqueStrings(left.matchedKeywords, right.matchedKeywords),
    subjectPriorityMatched: left.subjectPriorityMatched || right.subjectPriorityMatched,
    matchedRequiredConditions: mergeUniqueStrings(
      left.matchedRequiredConditions,
      right.matchedRequiredConditions,
    ),
  };
}

function collectMatchedLessons(input: {
  readonly subjectName: string;
  readonly gradeLevel: number;
  readonly distribution: readonly { readonly lessonName: string }[];
}): {
  readonly lessons: readonly MatchedLesson[];
  readonly requirements: readonly EducationPlanDigitalCompetencyRequirementContext[];
} {
  const lessons: MatchedLesson[] = [];
  const requirementTextByRef = new Map<string, string>();

  input.distribution.forEach((row, distributionIndex) => {
    const match = matchSubjectGroupPlanPl1RequirementKnowledge({
      subjectName: input.subjectName,
      gradeLevel: input.gradeLevel,
      lessonName: row.lessonName,
    });

    if (match.status !== 'MATCHED') {
      return;
    }

    if (match.card.requirementRefs.length !== match.card.suggestedRequirements.length) {
      throw new EducationPlanDigitalCompetencyLessonOpportunityInvariantError(
        `Knowledge card ${match.card.id} has misaligned stable requirement references.`,
      );
    }

    const refs: string[] = [];

    match.card.requirementRefs.forEach((requirementRef, index) => {
      const requirementText = match.card.suggestedRequirements[index];
      if (requirementText === undefined || requirementText.trim().length === 0) {
        throw new EducationPlanDigitalCompetencyLessonOpportunityInvariantError(
          `Knowledge card ${match.card.id} has missing canonical requirement text.`,
        );
      }

      const existing = requirementTextByRef.get(requirementRef);
      if (existing !== undefined && existing !== requirementText) {
        throw new EducationPlanDigitalCompetencyLessonOpportunityInvariantError(
          `Stable requirement ref ${requirementRef} resolves to conflicting canonical text.`,
        );
      }

      requirementTextByRef.set(requirementRef, requirementText);
      refs.push(requirementRef);
    });

    lessons.push({
      distributionIndex,
      lessonName: row.lessonName,
      logicalLessonKey: normalizeLogicalLessonName(row.lessonName),
      requirementRefs: refs,
    });
  });

  return {
    lessons,
    requirements: [...requirementTextByRef.entries()].map(([requirementRef, requirementText]) => ({
      requirementRef,
      requirementText,
    })),
  };
}

function buildRequirementCandidateIndex(input: {
  readonly requestedRefs: ReadonlySet<string>;
  readonly results: readonly {
    readonly requirementRef: string;
    readonly candidates: readonly EducationPlanDigitalCompetencyRequirementCandidate[];
  }[];
}): ReadonlyMap<string, readonly EducationPlanDigitalCompetencyRequirementCandidate[]> {
  const byRef = new Map<string, readonly EducationPlanDigitalCompetencyRequirementCandidate[]>();

  for (const result of input.results) {
    if (!input.requestedRefs.has(result.requirementRef)) {
      throw new EducationPlanDigitalCompetencyLessonOpportunityInvariantError(
        `Deterministic retrieval returned unknown requirement ref ${result.requirementRef}.`,
      );
    }

    if (byRef.has(result.requirementRef)) {
      throw new EducationPlanDigitalCompetencyLessonOpportunityInvariantError(
        `Deterministic retrieval returned duplicate requirement ref ${result.requirementRef}.`,
      );
    }

    byRef.set(result.requirementRef, result.candidates);
  }

  for (const ref of input.requestedRefs) {
    if (!byRef.has(ref)) {
      throw new EducationPlanDigitalCompetencyLessonOpportunityInvariantError(
        `Deterministic retrieval omitted requested requirement ref ${ref}.`,
      );
    }
  }

  return byRef;
}

function buildOpportunities(input: {
  readonly lessons: readonly MatchedLesson[];
  readonly candidatesByRequirement: ReadonlyMap<
    string,
    readonly EducationPlanDigitalCompetencyRequirementCandidate[]
  >;
}): readonly EducationPlanDigitalCompetencyLessonOpportunity[] {
  const aggregated = new Map<string, MutableOpportunity>();

  for (const lesson of input.lessons) {
    for (const requirementRef of lesson.requirementRefs) {
      const requirementCandidates = input.candidatesByRequirement.get(requirementRef) ?? [];

      for (const requirementCandidate of requirementCandidates) {
        const key = `${lesson.logicalLessonKey}\u0000${requirementCandidate.digitalCompetencyComponentId}`;
        const existing = aggregated.get(key);

        if (existing === undefined) {
          aggregated.set(key, {
            distributionIndex: lesson.distributionIndex,
            lessonName: lesson.lessonName,
            digitalCompetencyComponentId: requirementCandidate.digitalCompetencyComponentId,
            subjectRequirementRefs: [requirementRef],
            candidate: requirementCandidate.candidate,
          });
          continue;
        }

        if (lesson.distributionIndex < existing.distributionIndex) {
          existing.distributionIndex = lesson.distributionIndex;
          existing.lessonName = lesson.lessonName;
        }

        existing.subjectRequirementRefs = mergeUniqueStrings(existing.subjectRequirementRefs, [
          requirementRef,
        ]);
        existing.candidate = mergeCandidateEvidence(
          existing.candidate,
          requirementCandidate.candidate,
        );
      }
    }
  }

  return [...aggregated.values()]
    .sort((left, right) => {
      if (left.distributionIndex !== right.distributionIndex) {
        return left.distributionIndex - right.distributionIndex;
      }
      if (right.candidate.score !== left.candidate.score) {
        return right.candidate.score - left.candidate.score;
      }
      return left.candidate.componentCode.localeCompare(right.candidate.componentCode, 'vi', {
        numeric: true,
      });
    })
    .map((value) => ({
      target: {
        kind: 'PL3_DISTRIBUTION' as const,
        distributionIndex: value.distributionIndex,
        lessonNameSnapshot: value.lessonName,
      },
      digitalCompetencyComponentId: value.digitalCompetencyComponentId,
      subjectRequirementRefs: value.subjectRequirementRefs,
      candidate: value.candidate,
    }));
}

export class EducationPlanDigitalCompetencyLessonOpportunityService {
  constructor(
    private readonly repository: EducationPlanDigitalCompetencyLessonOpportunityRepository,
  ) {}

  async getLessonOpportunities(
    principal: AuthenticatedPrincipal,
    educationPlanId: string,
  ): Promise<EducationPlanDigitalCompetencyLessonOpportunityResult> {
    const plan = await this.repository.readOwnedPlanForLessonOpportunities({
      id: validatePlanId(educationPlanId),
      schoolUnitId: principal.schoolUnitId,
      ownerMembershipId: principal.schoolUnitMembershipId,
    });

    if (plan === null) {
      throw new EducationPlanDigitalCompetencyLessonOpportunityNotFoundError();
    }

    if (plan.gradeLevel < 6 || plan.gradeLevel > 9) {
      throw new EducationPlanDigitalCompetencyLessonOpportunityUnsupportedGradeError();
    }

    if (plan.conditions === null || plan.distribution === null || plan.distribution.length === 0) {
      throw new EducationPlanDigitalCompetencyLessonOpportunityInputIncompleteError();
    }

    const matched = collectMatchedLessons({
      subjectName: plan.subjectName,
      gradeLevel: plan.gradeLevel,
      distribution: plan.distribution,
    });

    if (matched.requirements.length === 0) {
      return {
        status: 'NO_RELEVANT_OPPORTUNITY',
        planRevision: plan.planRevision,
        reason: 'NO_EXACT_YCCD_MATCH',
        opportunities: [],
      };
    }

    const retrieval = await this.repository.retrieveRequirementCandidates({
      subjectName: plan.subjectName,
      gradeLevel: plan.gradeLevel,
      conditions: plan.conditions,
      requirements: matched.requirements,
    });

    const requestedRefs = new Set(
      matched.requirements.map((requirement) => requirement.requirementRef),
    );
    const candidatesByRequirement = buildRequirementCandidateIndex({
      requestedRefs,
      results: retrieval.requirements,
    });

    const opportunities = buildOpportunities({
      lessons: matched.lessons,
      candidatesByRequirement,
    });

    if (opportunities.length === 0) {
      return {
        status: 'NO_RELEVANT_OPPORTUNITY',
        planRevision: plan.planRevision,
        reason: 'NO_DIGITAL_COMPETENCY_MATCH',
        opportunities: [],
      };
    }

    return {
      status: 'CANDIDATES_FOUND',
      planRevision: plan.planRevision,
      frameworkVersion: retrieval.frameworkVersion,
      gradeBand: retrieval.gradeBand,
      proficiencyLevel: retrieval.proficiencyLevel,
      mappingRules: retrieval.mappingRules,
      opportunities,
    };
  }
}
