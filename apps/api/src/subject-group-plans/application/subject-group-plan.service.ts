import type {
  SubjectGroupPlan,
  SubjectGroupPlanDetail,
  SubjectGroupPlanPl1RequirementSuggestionsSnapshot,
  SubjectGroupPlanSource,
  SubjectGroupPlanStructuredContent,
  SubjectGroupPlanStructuredContentSnapshot,
} from '@teaching-plan-ai/contracts';

import type { AuthenticatedPrincipal } from '../../authentication/application/authenticated-principal';
import type { CurrentContextIdentity } from '../../current-context/application/current-context.repository-port';
import {
  CurrentContextNotFoundError,
  CurrentContextRoleForbiddenError,
} from '../../current-context/application/current-context.service';
import type { CurrentContextService } from '../../current-context/application/current-context.service';
import type { SubjectGroupPlanRepository } from './subject-group-plan.repository-port';
import { subjectGroupPlanPl1RequirementKnowledgeCards } from './subject-group-plan-pl1-requirement-knowledge-catalog';
import { matchSubjectGroupPlanPl1RequirementKnowledge } from './subject-group-plan-pl1-requirement-knowledge';

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export type SubjectGroupPlanConflictReason =
  | 'PLAN_ALREADY_EXISTS'
  | 'PLAN_NOT_DRAFT'
  | 'SOURCE_NOT_ELIGIBLE'
  | 'SOURCE_ALREADY_ADDED'
  | 'PLAN_INCOMPLETE'
  | 'PLAN_CHANGED';

export class SubjectGroupPlanValidationError extends Error {
  constructor() {
    super('Subject Group Plan request is invalid.');
    this.name = 'SubjectGroupPlanValidationError';
  }
}

export class SubjectGroupPlanForbiddenError extends Error {
  constructor() {
    super('Authenticated principal cannot manage this Subject Group Plan.');
    this.name = 'SubjectGroupPlanForbiddenError';
  }
}

export class SubjectGroupPlanConflictError extends Error {
  constructor(readonly reason: SubjectGroupPlanConflictReason) {
    super(`Subject Group Plan conflict: ${reason}.`);
    this.name = 'SubjectGroupPlanConflictError';
  }
}

function validateUuid(value: string): string {
  if (!uuidPattern.test(value)) {
    throw new SubjectGroupPlanValidationError();
  }

  return value;
}

function validateAcademicYear(value: string): string {
  const normalized = value.trim();
  const result = /^([0-9]{4})-([0-9]{4})$/.exec(normalized);

  if (result === null) {
    throw new SubjectGroupPlanValidationError();
  }

  const startYear = Number(result[1]);
  const endYear = Number(result[2]);

  if (endYear !== startYear + 1) {
    throw new SubjectGroupPlanValidationError();
  }

  return normalized;
}

type Pl1Document = SubjectGroupPlanStructuredContent['documents'][number];
type Pl1Situation = Pl1Document['situation'];
type Pl1EquipmentItem = Pl1Situation['equipment'][number];
type Pl1FacilityItem = Pl1Situation['facilities'][number];
type Pl1DistributionItem = Pl1Document['distribution'][number];
type Pl1ElectiveTopicItem = Pl1Document['electiveTopics'][number];
type Pl1PeriodicAssessmentItem = Pl1Document['periodicAssessments'][number];

type UnknownRecord = Record<string, unknown>;

const subjectGroupPl1MaximumDocuments = 100;
const subjectGroupPl1MaximumItems = 1_000;
const subjectGroupPl1MaximumTextLength = 2_000;
const subjectGroupPl1MaximumNameLength = 500;
const subjectGroupPl1MaximumPeriods = 999;
const subjectGroupPl1MaximumCount = 1_000_000;

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function hasExactKeys(record: UnknownRecord, expectedKeys: readonly string[]): boolean {
  const actualKeys = Object.keys(record).sort();
  const normalizedExpectedKeys = [...expectedKeys].sort();

  return (
    actualKeys.length === normalizedExpectedKeys.length &&
    actualKeys.every((key, index) => key === normalizedExpectedKeys[index])
  );
}

function readArray(record: UnknownRecord, key: string, maximumLength: number): readonly unknown[] {
  const value = record[key];

  if (!Array.isArray(value) || value.length > maximumLength) {
    throw new SubjectGroupPlanValidationError();
  }

  return value;
}

function readRequiredStructuredString(
  record: UnknownRecord,
  key: string,
  maximumLength: number,
): string {
  const value = record[key];

  if (typeof value !== 'string') {
    throw new SubjectGroupPlanValidationError();
  }

  const normalized = value.trim();

  if (normalized.length === 0 || normalized.length > maximumLength) {
    throw new SubjectGroupPlanValidationError();
  }

  return normalized;
}

function readStructuredString(record: UnknownRecord, key: string, maximumLength: number): string {
  const value = record[key];

  if (typeof value !== 'string') {
    throw new SubjectGroupPlanValidationError();
  }

  const normalized = value.trim();

  if (normalized.length > maximumLength) {
    throw new SubjectGroupPlanValidationError();
  }

  return normalized;
}

function readNullableCount(record: UnknownRecord, key: string): number | null {
  const value = record[key];

  if (value === null) {
    return null;
  }

  if (
    typeof value !== 'number' ||
    !Number.isSafeInteger(value) ||
    value < 0 ||
    value > subjectGroupPl1MaximumCount
  ) {
    throw new SubjectGroupPlanValidationError();
  }

  return value;
}

function readPeriods(record: UnknownRecord): number {
  const value = record['periods'];

  if (
    typeof value !== 'number' ||
    !Number.isSafeInteger(value) ||
    value < 1 ||
    value > subjectGroupPl1MaximumPeriods
  ) {
    throw new SubjectGroupPlanValidationError();
  }

  return value;
}

function readRequirements(record: UnknownRecord): readonly string[] {
  return readArray(record, 'requirements', subjectGroupPl1MaximumItems).map((value) => {
    if (typeof value !== 'string') {
      throw new SubjectGroupPlanValidationError();
    }

    const normalized = value.trim();

    if (normalized.length === 0 || normalized.length > subjectGroupPl1MaximumTextLength) {
      throw new SubjectGroupPlanValidationError();
    }

    return normalized;
  });
}

function parseProfessionalStandard(
  record: UnknownRecord,
): Pl1Situation['teachingStaff']['professionalStandard'] {
  if (!hasExactKeys(record, ['fair', 'good', 'satisfactory', 'unsatisfactory'])) {
    throw new SubjectGroupPlanValidationError();
  }

  return {
    good: readNullableCount(record, 'good'),
    fair: readNullableCount(record, 'fair'),
    satisfactory: readNullableCount(record, 'satisfactory'),
    unsatisfactory: readNullableCount(record, 'unsatisfactory'),
  };
}

function parseTeachingStaff(value: unknown): Pl1Situation['teachingStaff'] {
  if (
    !isRecord(value) ||
    !hasExactKeys(value, [
      'collegeCount',
      'postgraduateCount',
      'professionalStandard',
      'teacherCount',
      'universityCount',
    ]) ||
    !isRecord(value['professionalStandard'])
  ) {
    throw new SubjectGroupPlanValidationError();
  }

  return {
    teacherCount: readNullableCount(value, 'teacherCount'),
    collegeCount: readNullableCount(value, 'collegeCount'),
    universityCount: readNullableCount(value, 'universityCount'),
    postgraduateCount: readNullableCount(value, 'postgraduateCount'),
    professionalStandard: parseProfessionalStandard(value['professionalStandard']),
  };
}

function parseEquipmentItem(value: unknown): Pl1EquipmentItem {
  if (
    !isRecord(value) ||
    !hasExactKeys(value, ['experimentPracticeLessons', 'name', 'notes', 'quantity'])
  ) {
    throw new SubjectGroupPlanValidationError();
  }

  return {
    name: readRequiredStructuredString(value, 'name', subjectGroupPl1MaximumNameLength),
    quantity: readNullableCount(value, 'quantity'),
    experimentPracticeLessons: readStructuredString(
      value,
      'experimentPracticeLessons',
      subjectGroupPl1MaximumTextLength,
    ),
    notes: readStructuredString(value, 'notes', subjectGroupPl1MaximumTextLength),
  };
}

function parseFacilityItem(value: unknown): Pl1FacilityItem {
  if (!isRecord(value) || !hasExactKeys(value, ['name', 'notes', 'quantity', 'usageScope'])) {
    throw new SubjectGroupPlanValidationError();
  }

  return {
    name: readRequiredStructuredString(value, 'name', subjectGroupPl1MaximumNameLength),
    quantity: readNullableCount(value, 'quantity'),
    usageScope: readStructuredString(value, 'usageScope', subjectGroupPl1MaximumTextLength),
    notes: readStructuredString(value, 'notes', subjectGroupPl1MaximumTextLength),
  };
}

function parseSituation(value: unknown): Pl1Situation {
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
    throw new SubjectGroupPlanValidationError();
  }

  return {
    classCount: readNullableCount(value, 'classCount'),
    studentCount: readNullableCount(value, 'studentCount'),
    electiveStudentCount: readNullableCount(value, 'electiveStudentCount'),
    teachingStaff: parseTeachingStaff(value['teachingStaff']),
    equipment: readArray(value, 'equipment', subjectGroupPl1MaximumItems).map(parseEquipmentItem),
    facilities: readArray(value, 'facilities', subjectGroupPl1MaximumItems).map(parseFacilityItem),
  };
}

function parseDistributionItem(value: unknown): Pl1DistributionItem {
  if (!isRecord(value) || !hasExactKeys(value, ['lessonName', 'periods', 'requirements'])) {
    throw new SubjectGroupPlanValidationError();
  }

  return {
    lessonName: readRequiredStructuredString(value, 'lessonName', subjectGroupPl1MaximumNameLength),
    periods: readPeriods(value),
    requirements: readRequirements(value),
  };
}

function parseElectiveTopicItem(value: unknown): Pl1ElectiveTopicItem {
  if (!isRecord(value) || !hasExactKeys(value, ['periods', 'requirements', 'topicName'])) {
    throw new SubjectGroupPlanValidationError();
  }

  return {
    topicName: readRequiredStructuredString(value, 'topicName', subjectGroupPl1MaximumNameLength),
    periods: readPeriods(value),
    requirements: readRequirements(value),
  };
}

function readPeriodicAssessmentType(record: UnknownRecord): Pl1PeriodicAssessmentItem['type'] {
  const value = record['type'];

  if (
    value !== 'MIDTERM_1' &&
    value !== 'FINAL_1' &&
    value !== 'MIDTERM_2' &&
    value !== 'FINAL_2'
  ) {
    throw new SubjectGroupPlanValidationError();
  }

  return value;
}

function parsePeriodicAssessmentItem(value: unknown): Pl1PeriodicAssessmentItem {
  if (
    !isRecord(value) ||
    !hasExactKeys(value, ['duration', 'format', 'requirements', 'timing', 'type'])
  ) {
    throw new SubjectGroupPlanValidationError();
  }

  return {
    type: readPeriodicAssessmentType(value),
    duration: readStructuredString(value, 'duration', subjectGroupPl1MaximumTextLength),
    timing: readStructuredString(value, 'timing', subjectGroupPl1MaximumTextLength),
    requirements: readRequirements(value),
    format: readStructuredString(value, 'format', subjectGroupPl1MaximumTextLength),
  };
}

function parseOtherContents(record: UnknownRecord): readonly string[] {
  return readArray(record, 'otherContents', subjectGroupPl1MaximumItems).map((value) => {
    if (typeof value !== 'string') {
      throw new SubjectGroupPlanValidationError();
    }

    const normalized = value.trim();

    if (normalized.length === 0 || normalized.length > subjectGroupPl1MaximumTextLength) {
      throw new SubjectGroupPlanValidationError();
    }

    return normalized;
  });
}

function parsePl1Document(value: unknown): Pl1Document {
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
    ])
  ) {
    throw new SubjectGroupPlanValidationError();
  }

  const gradeLevel = value['gradeLevel'];

  if (
    typeof gradeLevel !== 'number' ||
    !Number.isSafeInteger(gradeLevel) ||
    gradeLevel < 1 ||
    gradeLevel > 12
  ) {
    throw new SubjectGroupPlanValidationError();
  }

  const periodicAssessments = readArray(value, 'periodicAssessments', 4).map(
    parsePeriodicAssessmentItem,
  );

  const assessmentTypes = new Set(periodicAssessments.map((item) => item.type));

  if (assessmentTypes.size !== periodicAssessments.length) {
    throw new SubjectGroupPlanValidationError();
  }

  return {
    subjectName: readRequiredStructuredString(value, 'subjectName', 160),
    gradeLevel,
    situation: parseSituation(value['situation']),
    distribution: readArray(value, 'distribution', subjectGroupPl1MaximumItems).map(
      parseDistributionItem,
    ),
    electiveTopics: readArray(value, 'electiveTopics', subjectGroupPl1MaximumItems).map(
      parseElectiveTopicItem,
    ),
    periodicAssessments,
    otherContents: parseOtherContents(value),
  };
}

function parseStructuredContentRequest(value: unknown): SubjectGroupPlanStructuredContent {
  if (
    !isRecord(value) ||
    !hasExactKeys(value, ['documents', 'schemaVersion']) ||
    value['schemaVersion'] !== 'PL1/v1'
  ) {
    throw new SubjectGroupPlanValidationError();
  }

  const documents = readArray(value, 'documents', subjectGroupPl1MaximumDocuments).map(
    parsePl1Document,
  );

  const documentKeys = new Set<string>();

  for (const document of documents) {
    const key = JSON.stringify([document.subjectName, document.gradeLevel]);

    if (documentKeys.has(key)) {
      throw new SubjectGroupPlanValidationError();
    }

    documentKeys.add(key);
  }

  return {
    schemaVersion: 'PL1/v1',
    documents,
  };
}

function toCurrentContextIdentity(principal: AuthenticatedPrincipal): CurrentContextIdentity {
  return {
    schoolUnitMembershipId: principal.schoolUnitMembershipId,
    userId: principal.userId,
    schoolUnitId: principal.schoolUnitId,
  };
}

export class SubjectGroupPlanService {
  constructor(
    private readonly repository: SubjectGroupPlanRepository,
    private readonly currentContextService: CurrentContextService,
    private readonly now: () => Date = () => new Date(),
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
        throw new SubjectGroupPlanForbiddenError();
      }

      throw error;
    }
  }

  async createDraft(
    principal: AuthenticatedPrincipal,
    subjectGroupId: string,
    academicYear: string,
  ): Promise<SubjectGroupPlan> {
    const validatedSubjectGroupId = validateUuid(subjectGroupId);
    const validatedAcademicYear = validateAcademicYear(academicYear);

    await this.requireSubjectGroupLeader(principal);

    const result = await this.repository.createDraft({
      schoolUnitId: principal.schoolUnitId,
      actorMembershipId: principal.schoolUnitMembershipId,
      subjectGroupId: validatedSubjectGroupId,
      academicYear: validatedAcademicYear,
    });

    if (result.status === 'FORBIDDEN') {
      throw new SubjectGroupPlanForbiddenError();
    }

    if (result.status === 'ALREADY_EXISTS') {
      throw new SubjectGroupPlanConflictError('PLAN_ALREADY_EXISTS');
    }

    return result.plan;
  }

  async addSource(
    principal: AuthenticatedPrincipal,
    subjectGroupPlanId: string,
    educationPlanId: string,
  ): Promise<SubjectGroupPlanSource> {
    const validatedSubjectGroupPlanId = validateUuid(subjectGroupPlanId);
    const validatedEducationPlanId = validateUuid(educationPlanId);

    await this.requireSubjectGroupLeader(principal);

    const result = await this.repository.addSource({
      schoolUnitId: principal.schoolUnitId,
      actorMembershipId: principal.schoolUnitMembershipId,
      subjectGroupPlanId: validatedSubjectGroupPlanId,
      educationPlanId: validatedEducationPlanId,
    });

    switch (result.status) {
      case 'ADDED':
        return result.source;

      case 'FORBIDDEN':
        throw new SubjectGroupPlanForbiddenError();

      case 'PLAN_NOT_DRAFT':
        throw new SubjectGroupPlanConflictError('PLAN_NOT_DRAFT');

      case 'SOURCE_NOT_ELIGIBLE':
        throw new SubjectGroupPlanConflictError('SOURCE_NOT_ELIGIBLE');

      case 'ALREADY_ADDED':
        throw new SubjectGroupPlanConflictError('SOURCE_ALREADY_ADDED');
    }
  }

  async readDetail(
    principal: AuthenticatedPrincipal,
    subjectGroupPlanId: string,
  ): Promise<SubjectGroupPlanDetail> {
    const validatedSubjectGroupPlanId = validateUuid(subjectGroupPlanId);

    await this.requireSubjectGroupLeader(principal);

    const detail = await this.repository.readDetail({
      schoolUnitId: principal.schoolUnitId,
      actorMembershipId: principal.schoolUnitMembershipId,
      subjectGroupPlanId: validatedSubjectGroupPlanId,
    });

    if (detail === null) {
      throw new SubjectGroupPlanForbiddenError();
    }

    return detail;
  }

  async getStructuredContent(
    principal: AuthenticatedPrincipal,
    subjectGroupPlanId: string,
  ): Promise<SubjectGroupPlanStructuredContentSnapshot> {
    const validatedSubjectGroupPlanId = validateUuid(subjectGroupPlanId);

    await this.requireSubjectGroupLeader(principal);

    const snapshot = await this.repository.readStructuredContent({
      schoolUnitId: principal.schoolUnitId,
      actorMembershipId: principal.schoolUnitMembershipId,
      subjectGroupPlanId: validatedSubjectGroupPlanId,
    });

    if (snapshot === null) {
      throw new SubjectGroupPlanForbiddenError();
    }

    return snapshot;
  }

  async getPl1RequirementSuggestions(
    principal: AuthenticatedPrincipal,
    subjectGroupPlanId: string,
    request: unknown,
  ): Promise<SubjectGroupPlanPl1RequirementSuggestionsSnapshot> {
    const structuredContent = parseStructuredContentRequest(request);
    const snapshot = await this.getStructuredContent(principal, subjectGroupPlanId);

    const documents = structuredContent.documents.map(
      (document, documentIndex) => ({
        documentIndex,
        subjectName: document.subjectName,
        gradeLevel: document.gradeLevel,
        distribution: document.distribution.map(
          (item, distributionIndex) => {
            const match = matchSubjectGroupPlanPl1RequirementKnowledge({
              subjectName: document.subjectName,
              gradeLevel: document.gradeLevel,
              lessonName: item.lessonName,
            });

            if (match.status === 'NO_MATCH') {
              return {
                distributionIndex,
                lessonName: item.lessonName,
                status: 'NO_MATCH' as const,
              };
            }

            return {
              distributionIndex,
              lessonName: item.lessonName,
              status: 'MATCHED' as const,
              knowledgeCardId: match.card.id,
              matchedBy: match.matchedBy,
              matchedText: match.matchedText,
              topicCode: match.card.topicCode,
              topicName: match.card.topicName,
              contentName: match.card.contentName,
              suggestedRequirements: match.card.suggestedRequirements,
              source: match.card.source,
            };
          },
        ),
      }),
    );

    const taxonomyDocuments = structuredContent.documents.map(
      (document, documentIndex) => {
        const topics = new Map<
          string,
          {
            readonly topicCode: string;
            readonly topicName: string;
            readonly contents: {
              readonly knowledgeCardId: string;
              readonly contentName: string;
              readonly suggestedRequirements: readonly string[];
              readonly source: {
                readonly title: string;
                readonly legalBasis: string;
                readonly sourceFile: string;
                readonly pageFrom: number;
                readonly pageTo: number;
              };
            }[];
          }
        >();

        for (const card of subjectGroupPlanPl1RequirementKnowledgeCards) {
          if (
            card.subjectName !== document.subjectName ||
            card.gradeLevel !== document.gradeLevel
          ) {
            continue;
          }

          const topicKey = `${card.topicCode}::${card.topicName}`;
          let topic = topics.get(topicKey);

          if (topic === undefined) {
            topic = {
              topicCode: card.topicCode,
              topicName: card.topicName,
              contents: [],
            };
            topics.set(topicKey, topic);
          }

          topic.contents.push({
            knowledgeCardId: card.id,
            contentName: card.contentName,
            suggestedRequirements: card.suggestedRequirements,
            source: card.source,
          });
        }

        return {
          documentIndex,
          subjectName: document.subjectName,
          gradeLevel: document.gradeLevel,
          topics: [...topics.values()],
        };
      },
    );

    return {
      subjectGroupPlanId: snapshot.subjectGroupPlanId,
      planRevision: snapshot.planRevision,
      planStatus: snapshot.planStatus,
      documents,
      taxonomyDocuments,
    };
  }
  async updateStructuredContent(
    principal: AuthenticatedPrincipal,
    subjectGroupPlanId: string,
    request: unknown,
  ): Promise<SubjectGroupPlanStructuredContentSnapshot> {
    const validatedSubjectGroupPlanId = validateUuid(subjectGroupPlanId);

    const structuredContent = parseStructuredContentRequest(request);

    await this.requireSubjectGroupLeader(principal);

    const result = await this.repository.updateStructuredContent({
      schoolUnitId: principal.schoolUnitId,
      actorMembershipId: principal.schoolUnitMembershipId,
      subjectGroupPlanId: validatedSubjectGroupPlanId,
      structuredContent,
      updatedAt: this.now(),
    });

    switch (result.status) {
      case 'UPDATED':
        return result.snapshot;

      case 'FORBIDDEN':
        throw new SubjectGroupPlanForbiddenError();

      case 'PLAN_NOT_DRAFT':
        throw new SubjectGroupPlanConflictError('PLAN_NOT_DRAFT');
    }
  }
  async finalize(
    principal: AuthenticatedPrincipal,
    subjectGroupPlanId: string,
  ): Promise<SubjectGroupPlan> {
    const validatedSubjectGroupPlanId = validateUuid(subjectGroupPlanId);

    await this.requireSubjectGroupLeader(principal);

    const result = await this.repository.finalize({
      schoolUnitId: principal.schoolUnitId,
      actorMembershipId: principal.schoolUnitMembershipId,
      subjectGroupPlanId: validatedSubjectGroupPlanId,
      finalizedAt: this.now(),
    });

    switch (result.status) {
      case 'FINALIZED':
        return result.plan;

      case 'FORBIDDEN':
        throw new SubjectGroupPlanForbiddenError();

      case 'PLAN_NOT_DRAFT':
        throw new SubjectGroupPlanConflictError('PLAN_NOT_DRAFT');

      case 'PLAN_INCOMPLETE':
        throw new SubjectGroupPlanConflictError('PLAN_INCOMPLETE');

      case 'PLAN_CHANGED':
        throw new SubjectGroupPlanConflictError('PLAN_CHANGED');
    }
  }
}
