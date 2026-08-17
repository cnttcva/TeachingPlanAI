import type {
  SubjectGroupPl1Document,
  SubjectGroupPlanStructuredContent,
} from '@teaching-plan-ai/contracts';
import { Injectable } from '@nestjs/common';

import type { AuthenticatedPrincipal } from '../../authentication/application/authenticated-principal';
import type { Pl1SubjectGroupPlanDocument } from './pl1-subject-group-plan-document';
import type {
  Pl1SubjectGroupPlanExportRepository,
  Pl1SubjectGroupPlanExportScope,
} from './pl1-subject-group-plan-export.repository-port';

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const periodicAssessmentTypes = new Set([
  'MIDTERM_1',
  'FINAL_1',
  'MIDTERM_2',
  'FINAL_2',
]);

const subjectGroupPl1MaximumDocuments = 100;
const subjectGroupPl1MaximumItems = 1_000;
const subjectGroupPl1MaximumTextLength = 2_000;
const subjectGroupPl1MaximumNameLength = 500;
const subjectGroupPl1MaximumPeriods = 999;
const subjectGroupPl1MaximumCount = 1_000_000;

type UnknownRecord = Record<string, unknown>;

export class Pl1SubjectGroupPlanExportNotFoundError extends Error {
  constructor() {
    super('Subject Group Plan export source was not found.');
    this.name = 'Pl1SubjectGroupPlanExportNotFoundError';
  }
}

export class Pl1SubjectGroupPlanExportForbiddenError extends Error {
  constructor() {
    super('Subject Group Plan export is forbidden for the current actor.');
    this.name = 'Pl1SubjectGroupPlanExportForbiddenError';
  }
}

export class Pl1SubjectGroupPlanExportNotFinalizedError extends Error {
  constructor() {
    super('Subject Group Plan must be finalized before PL I export.');
    this.name = 'Pl1SubjectGroupPlanExportNotFinalizedError';
  }
}

export class Pl1SubjectGroupPlanExportInvalidStateError extends Error {
  constructor() {
    super('Finalized Subject Group Plan does not have a valid PL I export state.');
    this.name = 'Pl1SubjectGroupPlanExportInvalidStateError';
  }
}

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function hasExactKeys(value: UnknownRecord, keys: readonly string[]): boolean {
  const actual = Object.keys(value).sort();
  const expected = [...keys].sort();

  return (
    actual.length === expected.length &&
    actual.every((key, index) => key === expected[index])
  );
}

function isNonBlankStringWithin(
  value: unknown,
  maximumLength: number,
): value is string {
  if (typeof value !== 'string') {
    return false;
  }

  const normalized = value.trim();

  return normalized.length > 0 && normalized.length <= maximumLength;
}

function isStructuredStringWithin(
  value: unknown,
  maximumLength: number,
): value is string {
  return typeof value === 'string' && value.trim().length <= maximumLength;
}

function isBoundedArray(
  value: unknown,
  maximumLength: number,
  predicate: (item: unknown) => boolean,
): value is readonly unknown[] {
  return (
    Array.isArray(value) &&
    value.length <= maximumLength &&
    value.every(predicate)
  );
}

function isNullableCount(value: unknown): value is number | null {
  return (
    value === null ||
    (typeof value === 'number' &&
      Number.isSafeInteger(value) &&
      value >= 0 &&
      value <= subjectGroupPl1MaximumCount)
  );
}

function isPeriods(value: unknown): value is number {
  return (
    typeof value === 'number' &&
    Number.isSafeInteger(value) &&
    value >= 1 &&
    value <= subjectGroupPl1MaximumPeriods
  );
}

function isRequirements(value: unknown): value is readonly string[] {
  return isBoundedArray(
    value,
    subjectGroupPl1MaximumItems,
    (item) =>
      isNonBlankStringWithin(
        item,
        subjectGroupPl1MaximumTextLength,
      ),
  );
}

function isTeachingStaff(value: unknown): boolean {
  if (
    !isRecord(value) ||
    !hasExactKeys(value, [
      'collegeCount',
      'postgraduateCount',
      'professionalStandard',
      'teacherCount',
      'universityCount',
    ])
  ) {
    return false;
  }

  const standard = value['professionalStandard'];

  return (
    isNullableCount(value['teacherCount']) &&
    isNullableCount(value['collegeCount']) &&
    isNullableCount(value['universityCount']) &&
    isNullableCount(value['postgraduateCount']) &&
    isRecord(standard) &&
    hasExactKeys(standard, [
      'fair',
      'good',
      'satisfactory',
      'unsatisfactory',
    ]) &&
    isNullableCount(standard['good']) &&
    isNullableCount(standard['fair']) &&
    isNullableCount(standard['satisfactory']) &&
    isNullableCount(standard['unsatisfactory'])
  );
}

function isEquipmentItem(value: unknown): boolean {
  return (
    isRecord(value) &&
    hasExactKeys(value, [
      'experimentPracticeLessons',
      'name',
      'notes',
      'quantity',
    ]) &&
    isNonBlankStringWithin(
      value['name'],
      subjectGroupPl1MaximumNameLength,
    ) &&
    isNullableCount(value['quantity']) &&
    isStructuredStringWithin(
      value['experimentPracticeLessons'],
      subjectGroupPl1MaximumTextLength,
    ) &&
    isStructuredStringWithin(
      value['notes'],
      subjectGroupPl1MaximumTextLength,
    )
  );
}

function isFacilityItem(value: unknown): boolean {
  return (
    isRecord(value) &&
    hasExactKeys(value, ['name', 'notes', 'quantity', 'usageScope']) &&
    isNonBlankStringWithin(
      value['name'],
      subjectGroupPl1MaximumNameLength,
    ) &&
    isNullableCount(value['quantity']) &&
    isStructuredStringWithin(
      value['usageScope'],
      subjectGroupPl1MaximumTextLength,
    ) &&
    isStructuredStringWithin(
      value['notes'],
      subjectGroupPl1MaximumTextLength,
    )
  );
}

function isSituation(value: unknown): boolean {
  if (
    !isRecord(value) ||
    !hasExactKeys(value, [
      'classCount',
      'electiveStudentCount',
      'equipment',
      'facilities',
      'studentCount',
      'teachingStaff',
    ])
  ) {
    return false;
  }

  return (
    isNullableCount(value['classCount']) &&
    isNullableCount(value['studentCount']) &&
    isNullableCount(value['electiveStudentCount']) &&
    isTeachingStaff(value['teachingStaff']) &&
    isBoundedArray(
      value['equipment'],
      subjectGroupPl1MaximumItems,
      isEquipmentItem,
    ) &&
    isBoundedArray(
      value['facilities'],
      subjectGroupPl1MaximumItems,
      isFacilityItem,
    )
  );
}

function isDistributionItem(value: unknown): boolean {
  return (
    isRecord(value) &&
    hasExactKeys(value, ['lessonName', 'periods', 'requirements']) &&
    isNonBlankStringWithin(
      value['lessonName'],
      subjectGroupPl1MaximumNameLength,
    ) &&
    isPeriods(value['periods']) &&
    isRequirements(value['requirements'])
  );
}

function isElectiveTopicItem(value: unknown): boolean {
  return (
    isRecord(value) &&
    hasExactKeys(value, ['periods', 'requirements', 'topicName']) &&
    isNonBlankStringWithin(
      value['topicName'],
      subjectGroupPl1MaximumNameLength,
    ) &&
    isPeriods(value['periods']) &&
    isRequirements(value['requirements'])
  );
}

function isPeriodicAssessmentItem(value: unknown): boolean {
  return (
    isRecord(value) &&
    hasExactKeys(value, [
      'duration',
      'format',
      'requirements',
      'timing',
      'type',
    ]) &&
    typeof value['type'] === 'string' &&
    periodicAssessmentTypes.has(value['type']) &&
    isStructuredStringWithin(
      value['duration'],
      subjectGroupPl1MaximumTextLength,
    ) &&
    isStructuredStringWithin(
      value['timing'],
      subjectGroupPl1MaximumTextLength,
    ) &&
    isRequirements(value['requirements']) &&
    isStructuredStringWithin(
      value['format'],
      subjectGroupPl1MaximumTextLength,
    )
  );
}

function isPl1Document(value: unknown): value is SubjectGroupPl1Document {
  if (
    !isRecord(value) ||
    !hasExactKeys(value, [
      'distribution',
      'electiveTopics',
      'gradeLevel',
      'otherContents',
      'periodicAssessments',
      'situation',
      'subjectName',
    ]) ||
    !isNonBlankStringWithin(value['subjectName'], 160) ||
    typeof value['gradeLevel'] !== 'number' ||
    !Number.isSafeInteger(value['gradeLevel']) ||
    value['gradeLevel'] < 1 ||
    value['gradeLevel'] > 12 ||
    !isSituation(value['situation']) ||
    !isBoundedArray(
      value['distribution'],
      subjectGroupPl1MaximumItems,
      isDistributionItem,
    ) ||
    !isBoundedArray(
      value['electiveTopics'],
      subjectGroupPl1MaximumItems,
      isElectiveTopicItem,
    ) ||
    !isBoundedArray(
      value['periodicAssessments'],
      4,
      isPeriodicAssessmentItem,
    ) ||
    !isBoundedArray(
      value['otherContents'],
      subjectGroupPl1MaximumItems,
      (item) =>
        isNonBlankStringWithin(
          item,
          subjectGroupPl1MaximumTextLength,
        ),
    )
  ) {
    return false;
  }

  const assessmentTypes = new Set(
    value['periodicAssessments'].map((item) =>
      isRecord(item) ? item['type'] : null,
    ),
  );

  return assessmentTypes.size === value['periodicAssessments'].length;
}

function isStructuredContent(
  value: unknown,
): value is SubjectGroupPlanStructuredContent {
  if (
    !isRecord(value) ||
    !hasExactKeys(value, ['documents', 'schemaVersion']) ||
    value['schemaVersion'] !== 'PL1/v1' ||
    !Array.isArray(value['documents']) ||
    value['documents'].length === 0 ||
    value['documents'].length > subjectGroupPl1MaximumDocuments ||
    !value['documents'].every(isPl1Document)
  ) {
    return false;
  }

  const documentKeys = new Set(
    value['documents'].map((document) =>
      isRecord(document)
        ? JSON.stringify([document['subjectName'], document['gradeLevel']])
        : '',
    ),
  );

  return documentKeys.size === value['documents'].length;
}

function toScope(
  principal: AuthenticatedPrincipal,
  subjectGroupPlanId: string,
): Pl1SubjectGroupPlanExportScope {
  if (!uuidPattern.test(subjectGroupPlanId)) {
    throw new Pl1SubjectGroupPlanExportNotFoundError();
  }

  return {
    subjectGroupPlanId,
    schoolUnitId: principal.schoolUnitId,
    actorMembershipId: principal.schoolUnitMembershipId,
    userId: principal.userId,
  };
}

@Injectable()
export class Pl1SubjectGroupPlanExportService {
  constructor(
    private readonly repository: Pl1SubjectGroupPlanExportRepository,
  ) {}

  async buildDocument(
    principal: AuthenticatedPrincipal,
    subjectGroupPlanId: string,
  ): Promise<Pl1SubjectGroupPlanDocument> {
    const source = await this.repository.readSource(
      toScope(principal, subjectGroupPlanId),
    );

    if (source === null) {
      throw new Pl1SubjectGroupPlanExportNotFoundError();
    }

    if (!source.actorRoleCodes.includes('SUBJECT_GROUP_LEADER')) {
      throw new Pl1SubjectGroupPlanExportForbiddenError();
    }

    if (source.plan.status !== 'FINALIZED') {
      throw new Pl1SubjectGroupPlanExportNotFinalizedError();
    }

    if (
      source.plan.finalizedAt === null ||
      Number.isNaN(Date.parse(source.plan.finalizedAt)) ||
      !isStructuredContent(source.plan.structuredContent)
    ) {
      throw new Pl1SubjectGroupPlanExportInvalidStateError();
    }

    return {
      schoolName: source.schoolName,
      subjectGroupName: source.subjectGroupName,
      academicYear: source.plan.academicYear,
      documents: source.plan.structuredContent.documents,
    };
  }
}
