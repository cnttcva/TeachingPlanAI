import type {
  EducationPlanStructuredContent,
  SubjectGroupPlanAggregationGroup,
  SubjectGroupPlanAggregationPreview,
  SubjectGroupPlanAggregationSource,
  SubjectGroupPlanConflictResolution,
} from '@teaching-plan-ai/contracts';

import type { AuthenticatedPrincipal } from '../../authentication/application/authenticated-principal';
import type { CurrentContextIdentity } from '../../current-context/application/current-context.repository-port';
import {
  CurrentContextNotFoundError,
  CurrentContextRoleForbiddenError,
} from '../../current-context/application/current-context.service';
import type { CurrentContextService } from '../../current-context/application/current-context.service';
import type { SubjectGroupPlanAggregationRepository } from './subject-group-plan-aggregation.repository-port';

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export class SubjectGroupPlanAggregationValidationError extends Error {
  constructor() {
    super('Subject Group Plan aggregation request is invalid.');
    this.name = 'SubjectGroupPlanAggregationValidationError';
  }
}

export class SubjectGroupPlanAggregationForbiddenError extends Error {
  constructor() {
    super('Authenticated principal cannot read this Subject Group Plan aggregation.');
    this.name = 'SubjectGroupPlanAggregationForbiddenError';
  }
}

export class SubjectGroupPlanAggregationSourceSnapshotMismatchError extends Error {
  constructor(readonly educationPlanId: string) {
    super(`Selected PL III source snapshot no longer matches ${educationPlanId}.`);
    this.name = 'SubjectGroupPlanAggregationSourceSnapshotMismatchError';
  }
}

function validateUuid(value: string): string {
  if (!uuidPattern.test(value)) {
    throw new SubjectGroupPlanAggregationValidationError();
  }

  return value;
}

function toCurrentContextIdentity(principal: AuthenticatedPrincipal): CurrentContextIdentity {
  return {
    schoolUnitMembershipId: principal.schoolUnitMembershipId,
    userId: principal.userId,
    schoolUnitId: principal.schoolUnitId,
  };
}

function compareExactStrings(left: string, right: string): number {
  if (left < right) {
    return -1;
  }

  if (left > right) {
    return 1;
  }

  return 0;
}

function compareSources(
  left: SubjectGroupPlanAggregationSource,
  right: SubjectGroupPlanAggregationSource,
): number {
  const subjectComparison = compareExactStrings(left.subjectName, right.subjectName);

  if (subjectComparison !== 0) {
    return subjectComparison;
  }

  if (left.gradeLevel !== right.gradeLevel) {
    return left.gradeLevel - right.gradeLevel;
  }

  return compareExactStrings(left.educationPlanId, right.educationPlanId);
}

function createContentFingerprint(content: EducationPlanStructuredContent): string {
  return JSON.stringify([
    content.schemaVersion,
    content.distribution.map((item) => [
      item.lessonName,
      item.periods,
      item.timing,
      item.teachingEquipment,
      item.teachingLocation,
    ]),
    content.electiveTopics.map((item) => [
      item.topicName,
      item.periods,
      item.timing,
      item.teachingEquipment,
      item.teachingLocation,
    ]),
    [...content.otherDuties],
  ]);
}

interface ValidConflictResolution {
  readonly resolution: SubjectGroupPlanConflictResolution;
  readonly canonicalContent: EducationPlanStructuredContent;
}

function findValidConflictResolution(
  sources: readonly SubjectGroupPlanAggregationSource[],
  resolutions: readonly SubjectGroupPlanConflictResolution[],
): ValidConflictResolution | null {
  const firstSource = sources[0];

  if (firstSource === undefined) {
    return null;
  }

  const resolution = resolutions.find(
    (candidate) =>
      candidate.subjectName === firstSource.subjectName &&
      candidate.gradeLevel === firstSource.gradeLevel,
  );

  if (resolution === undefined) {
    return null;
  }

  const selectedSource = sources.find(
    (source) =>
      source.educationPlanId === resolution.selectedEducationPlanId &&
      source.sourceRevision === resolution.selectedSourceRevision &&
      source.sourceFinalizedAt === resolution.selectedSourceFinalizedAt,
  );

  if (selectedSource === undefined) {
    return null;
  }

  return {
    resolution,
    canonicalContent: selectedSource.structuredContent,
  };
}

function createGroup(
  sources: readonly SubjectGroupPlanAggregationSource[],
  resolutions: readonly SubjectGroupPlanConflictResolution[],
): SubjectGroupPlanAggregationGroup {
  const firstSource = sources[0];

  if (firstSource === undefined) {
    throw new Error('Aggregation group must contain at least one source.');
  }

  if (sources.length === 1) {
    return {
      subjectName: firstSource.subjectName,
      gradeLevel: firstSource.gradeLevel,
      status: 'SINGLE',
      sources,
      canonicalContent: firstSource.structuredContent,
    };
  }

  const firstFingerprint = createContentFingerprint(firstSource.structuredContent);

  const identical = sources.every(
    (source) => createContentFingerprint(source.structuredContent) === firstFingerprint,
  );

  if (identical) {
    return {
      subjectName: firstSource.subjectName,
      gradeLevel: firstSource.gradeLevel,
      status: 'IDENTICAL',
      sources,
      canonicalContent: firstSource.structuredContent,
    };
  }

  const resolved = findValidConflictResolution(sources, resolutions);

  return {
    subjectName: firstSource.subjectName,
    gradeLevel: firstSource.gradeLevel,
    status: 'CONFLICT',
    sources,
    canonicalContent: resolved?.canonicalContent ?? null,
    ...(resolved === null
      ? {}
      : {
          resolution: resolved.resolution,
        }),
  };
}

function aggregateSources(
  sources: readonly SubjectGroupPlanAggregationSource[],
  resolutions: readonly SubjectGroupPlanConflictResolution[],
): readonly SubjectGroupPlanAggregationGroup[] {
  const sortedSources = [...sources].sort(compareSources);

  const groupedSources = new Map<string, SubjectGroupPlanAggregationSource[]>();

  for (const source of sortedSources) {
    const groupKey = JSON.stringify([source.subjectName, source.gradeLevel]);

    const existing = groupedSources.get(groupKey);

    if (existing === undefined) {
      groupedSources.set(groupKey, [source]);
    } else {
      existing.push(source);
    }
  }

  return Array.from(groupedSources.values(), (groupSources) =>
    createGroup(groupSources, resolutions),
  );
}

export class SubjectGroupPlanAggregationService {
  constructor(
    private readonly repository: SubjectGroupPlanAggregationRepository,
    private readonly currentContextService: CurrentContextService,
  ) {}

  private async requireSubjectGroupLeader(principal: AuthenticatedPrincipal): Promise<void> {
    try {
      await this.currentContextService.requireAnyActiveRoleForIdentity(
        toCurrentContextIdentity(principal),
        ['SUBJECT_GROUP_LEADER'],
      );
    } catch (error: unknown) {
      if (
        error instanceof CurrentContextRoleForbiddenError ||
        error instanceof CurrentContextNotFoundError
      ) {
        throw new SubjectGroupPlanAggregationForbiddenError();
      }

      throw error;
    }
  }

  async preview(
    principal: AuthenticatedPrincipal,
    subjectGroupPlanId: string,
  ): Promise<SubjectGroupPlanAggregationPreview> {
    const validatedSubjectGroupPlanId = validateUuid(subjectGroupPlanId);

    await this.requireSubjectGroupLeader(principal);

    const result = await this.repository.read({
      schoolUnitId: principal.schoolUnitId,
      actorMembershipId: principal.schoolUnitMembershipId,
      subjectGroupPlanId: validatedSubjectGroupPlanId,
    });

    if (result.status === 'FORBIDDEN') {
      throw new SubjectGroupPlanAggregationForbiddenError();
    }

    if (result.status === 'SOURCE_SNAPSHOT_MISMATCH') {
      throw new SubjectGroupPlanAggregationSourceSnapshotMismatchError(result.educationPlanId);
    }

    const groups = aggregateSources(result.sources, result.resolutions ?? []);

    const status =
      groups.length === 0
        ? 'EMPTY'
        : groups.some((group) => group.status === 'CONFLICT' && group.resolution === undefined)
          ? 'CONFLICT'
          : 'READY';

    return {
      subjectGroupPlanId: result.subjectGroupPlanId,
      academicYear: result.academicYear,
      planStatus: result.planStatus,
      status,
      groups,
    };
  }
}
