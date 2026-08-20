import { createHash } from 'node:crypto';

import type {
  CreateEducationPlanRequest,
  EducationPlan,
  EducationPlanConditions,
  EducationPlanDetail,
  EducationPlanDocxImportPreview,
  EducationPlanPl3DistributionItem,
  EducationPlanPl3ElectiveTopicItem,
  EducationPlanStructuredContentSnapshot,
  UpdateEducationPlanConditionsRequest,
  UpdateEducationPlanContentRequest,
  UpdateEducationPlanStructuredContentRequest,
} from '@teaching-plan-ai/contracts';

import type { AuthenticatedPrincipal } from '../../authentication/application/authenticated-principal';
import type {
  EducationPlanDocumentSource,
  EducationPlanDocumentTextExtractor,
} from './document-text-extractor-port';
import type {
  EducationPlanOwnerScope,
  EducationPlanRepository,
} from './education-plan.repository-port';

type UnknownRecord = Record<string, unknown>;

const educationPlanContentMaximumLength = 500_000;
const educationPlanAdditionalNotesMaximumLength = 4_000;
const educationPlanMaximumClassSize = 200;

const educationPlanMaximumDistributionItems = 500;
const educationPlanMaximumElectiveTopicItems = 100;
const educationPlanMaximumOtherDuties = 100;
const educationPlanStructuredNameMaximumLength = 500;
const educationPlanStructuredTimingMaximumLength = 200;
const educationPlanStructuredEquipmentMaximumLength = 1_000;
const educationPlanStructuredLocationMaximumLength = 500;
const educationPlanStructuredOtherDutyMaximumLength = 1_000;
const educationPlanStructuredMaximumPeriods = 999;

export const educationPlanDocxMaximumFileSize = 10 * 1024 * 1024;

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export class EducationPlanValidationError extends Error {
  constructor() {
    super('Education Plan request is invalid.');
    this.name = 'EducationPlanValidationError';
  }
}

export class EducationPlanNotFoundError extends Error {
  constructor() {
    super('Education Plan was not found.');
    this.name = 'EducationPlanNotFoundError';
  }
}

export class EducationPlanDocumentImportError extends Error {
  constructor() {
    super('Education Plan DOCX document is invalid.');
    this.name = 'EducationPlanDocumentImportError';
  }
}

export class EducationPlanDocumentImportTargetNotEmptyError extends Error {
  constructor() {
    super('Education Plan DOCX import requires an empty DRAFT plan.');
    this.name = 'EducationPlanDocumentImportTargetNotEmptyError';
  }
}

export class EducationPlanDocumentPreviewMismatchError extends Error {
  constructor() {
    super('Education Plan DOCX preview no longer matches the submitted file.');
    this.name = 'EducationPlanDocumentPreviewMismatchError';
  }
}

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readRequiredString(record: UnknownRecord, key: string, maxLength: number): string {
  const value = record[key];

  if (typeof value !== 'string') {
    throw new EducationPlanValidationError();
  }

  const normalized = value.trim();

  if (normalized.length === 0 || normalized.length > maxLength) {
    throw new EducationPlanValidationError();
  }

  return normalized;
}

function readAcademicYear(record: UnknownRecord): string {
  const academicYear = readRequiredString(record, 'academicYear', 9);
  const match = /^([0-9]{4})-([0-9]{4})$/.exec(academicYear);

  if (match === null) {
    throw new EducationPlanValidationError();
  }

  const startYear = Number(match[1]);
  const endYear = Number(match[2]);

  if (endYear !== startYear + 1) {
    throw new EducationPlanValidationError();
  }

  return academicYear;
}

function readGradeLevel(record: UnknownRecord): number {
  const value = record['gradeLevel'];

  if (typeof value !== 'number' || !Number.isInteger(value) || value < 1 || value > 12) {
    throw new EducationPlanValidationError();
  }

  return value;
}

function parseCreateRequest(value: unknown): CreateEducationPlanRequest {
  if (!isRecord(value)) {
    throw new EducationPlanValidationError();
  }

  return {
    title: readRequiredString(value, 'title', 240),
    academicYear: readAcademicYear(value),
    subjectName: readRequiredString(value, 'subjectName', 160),
    gradeLevel: readGradeLevel(value),
  };
}

function parseUpdateContentRequest(value: unknown): UpdateEducationPlanContentRequest {
  if (!isRecord(value)) {
    throw new EducationPlanValidationError();
  }

  const contentText = value['contentText'];

  if (
    typeof contentText !== 'string' ||
    contentText.trim().length === 0 ||
    contentText.length > educationPlanContentMaximumLength
  ) {
    throw new EducationPlanValidationError();
  }

  return {
    contentText,
  };
}

function hasExactAdministrativeMetadataKeys(record: UnknownRecord): boolean {
  const expectedKeys = ['signingDate', 'signingPlace', 'subjectGroupName'];
  const actualKeys = Object.keys(record).sort();

  return (
    actualKeys.length === expectedKeys.length &&
    actualKeys.every((key, index) => key === expectedKeys[index])
  );
}

function readNullableAdministrativeText(
  record: UnknownRecord,
  key: 'subjectGroupName' | 'signingPlace',
  maximumLength: number,
): string | null {
  const value = record[key];

  if (value === null) {
    return null;
  }

  if (typeof value !== 'string') {
    throw new EducationPlanValidationError();
  }

  const normalized = value.trim();

  if (normalized.length === 0) {
    return null;
  }

  if (normalized.length > maximumLength) {
    throw new EducationPlanValidationError();
  }

  return normalized;
}

function readAdministrativeSigningDate(record: UnknownRecord): string | null {
  const value = record['signingDate'];

  if (value === null) {
    return null;
  }

  if (typeof value !== 'string') {
    throw new EducationPlanValidationError();
  }

  const normalized = value.trim();

  if (normalized.length === 0) {
    return null;
  }

  if (!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(normalized)) {
    throw new EducationPlanValidationError();
  }

  const parsed = new Date(`${normalized}T00:00:00.000Z`);

  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== normalized) {
    throw new EducationPlanValidationError();
  }

  return normalized;
}

function parseAdministrativeMetadataRequest(value: unknown): {
  readonly subjectGroupName: string | null;
  readonly signingPlace: string | null;
  readonly signingDate: string | null;
} {
  if (!isRecord(value) || !hasExactAdministrativeMetadataKeys(value)) {
    throw new EducationPlanValidationError();
  }

  return {
    subjectGroupName: readNullableAdministrativeText(value, 'subjectGroupName', 240),
    signingPlace: readNullableAdministrativeText(value, 'signingPlace', 160),
    signingDate: readAdministrativeSigningDate(value),
  };
}
function isInternetAccess(value: unknown): value is EducationPlanConditions['internetAccess'] {
  return value === 'NONE' || value === 'LIMITED' || value === 'STABLE';
}

function isStudentDeviceAccess(
  value: unknown,
): value is EducationPlanConditions['studentDeviceAccess'] {
  return (
    value === 'NONE' || value === 'SHARED' || value === 'MOST_STUDENTS' || value === 'ONE_TO_ONE'
  );
}

function isStudentDigitalReadiness(
  value: unknown,
): value is EducationPlanConditions['studentDigitalReadiness'] {
  return value === 'LOW' || value === 'MIXED' || value === 'ADEQUATE' || value === 'HIGH';
}

function readBoolean(record: UnknownRecord, key: string): boolean {
  const value = record[key];

  if (typeof value !== 'boolean') {
    throw new EducationPlanValidationError();
  }

  return value;
}

function readClassSize(record: UnknownRecord): number | null {
  const value = record['classSize'];

  if (value === null) {
    return null;
  }

  if (
    typeof value !== 'number' ||
    !Number.isInteger(value) ||
    value < 1 ||
    value > educationPlanMaximumClassSize
  ) {
    throw new EducationPlanValidationError();
  }

  return value;
}

function readAdditionalNotes(record: UnknownRecord): string {
  const value = record['additionalNotes'];

  if (typeof value !== 'string' || value.length > educationPlanAdditionalNotesMaximumLength) {
    throw new EducationPlanValidationError();
  }

  return value.trim();
}

function parseConditionsRequest(value: unknown): UpdateEducationPlanConditionsRequest {
  if (!isRecord(value)) {
    throw new EducationPlanValidationError();
  }

  const internetAccess = value['internetAccess'];
  const studentDeviceAccess = value['studentDeviceAccess'];
  const studentDigitalReadiness = value['studentDigitalReadiness'];

  if (
    !isInternetAccess(internetAccess) ||
    !isStudentDeviceAccess(studentDeviceAccess) ||
    !isStudentDigitalReadiness(studentDigitalReadiness)
  ) {
    throw new EducationPlanValidationError();
  }

  return {
    internetAccess,
    studentDeviceAccess,
    teacherDeviceAvailable: readBoolean(value, 'teacherDeviceAvailable'),
    classroomDisplayAvailable: readBoolean(value, 'classroomDisplayAvailable'),
    computerLabAvailable: readBoolean(value, 'computerLabAvailable'),
    studentDigitalReadiness,
    classSize: readClassSize(value),
    additionalNotes: readAdditionalNotes(value),
  };
}

function hasExactKeys(record: UnknownRecord, expectedKeys: readonly string[]): boolean {
  const actualKeys = Object.keys(record).sort();
  const normalizedExpectedKeys = [...expectedKeys].sort();

  return (
    actualKeys.length === normalizedExpectedKeys.length &&
    actualKeys.every((key, index) => key === normalizedExpectedKeys[index])
  );
}

function readStructuredString(record: UnknownRecord, key: string, maxLength: number): string {
  const value = record[key];

  if (typeof value !== 'string') {
    throw new EducationPlanValidationError();
  }

  const normalized = value.trim();

  if (normalized.length > maxLength) {
    throw new EducationPlanValidationError();
  }

  return normalized;
}

function readStructuredPeriods(record: UnknownRecord): number {
  const periods = record['periods'];

  if (
    typeof periods !== 'number' ||
    !Number.isInteger(periods) ||
    periods < 1 ||
    periods > educationPlanStructuredMaximumPeriods
  ) {
    throw new EducationPlanValidationError();
  }

  return periods;
}

function readStructuredArray(
  record: UnknownRecord,
  key: string,
  maximumLength: number,
): readonly unknown[] {
  const value = record[key];

  if (!Array.isArray(value) || value.length > maximumLength) {
    throw new EducationPlanValidationError();
  }

  return value;
}

function parseDistributionItem(value: unknown): EducationPlanPl3DistributionItem {
  if (
    !isRecord(value) ||
    !hasExactKeys(value, [
      'lessonName',
      'periods',
      'timing',
      'teachingEquipment',
      'teachingLocation',
    ])
  ) {
    throw new EducationPlanValidationError();
  }

  return {
    lessonName: readRequiredString(value, 'lessonName', educationPlanStructuredNameMaximumLength),
    periods: readStructuredPeriods(value),
    timing: readStructuredString(value, 'timing', educationPlanStructuredTimingMaximumLength),
    teachingEquipment: readStructuredString(
      value,
      'teachingEquipment',
      educationPlanStructuredEquipmentMaximumLength,
    ),
    teachingLocation: readStructuredString(
      value,
      'teachingLocation',
      educationPlanStructuredLocationMaximumLength,
    ),
  };
}

function parseElectiveTopicItem(value: unknown): EducationPlanPl3ElectiveTopicItem {
  if (
    !isRecord(value) ||
    !hasExactKeys(value, [
      'topicName',
      'periods',
      'timing',
      'teachingEquipment',
      'teachingLocation',
    ])
  ) {
    throw new EducationPlanValidationError();
  }

  return {
    topicName: readRequiredString(value, 'topicName', educationPlanStructuredNameMaximumLength),
    periods: readStructuredPeriods(value),
    timing: readStructuredString(value, 'timing', educationPlanStructuredTimingMaximumLength),
    teachingEquipment: readStructuredString(
      value,
      'teachingEquipment',
      educationPlanStructuredEquipmentMaximumLength,
    ),
    teachingLocation: readStructuredString(
      value,
      'teachingLocation',
      educationPlanStructuredLocationMaximumLength,
    ),
  };
}

function parseOtherDuty(value: unknown): string {
  if (typeof value !== 'string') {
    throw new EducationPlanValidationError();
  }

  const normalized = value.trim();

  if (
    normalized.length === 0 ||
    normalized.length > educationPlanStructuredOtherDutyMaximumLength
  ) {
    throw new EducationPlanValidationError();
  }

  return normalized;
}

function parseStructuredContentRequest(
  value: unknown,
): UpdateEducationPlanStructuredContentRequest {
  if (
    !isRecord(value) ||
    !hasExactKeys(value, ['schemaVersion', 'distribution', 'electiveTopics', 'otherDuties']) ||
    value['schemaVersion'] !== 'PL3/v1'
  ) {
    throw new EducationPlanValidationError();
  }

  const distribution = readStructuredArray(
    value,
    'distribution',
    educationPlanMaximumDistributionItems,
  ).map(parseDistributionItem);

  const electiveTopics = readStructuredArray(
    value,
    'electiveTopics',
    educationPlanMaximumElectiveTopicItems,
  ).map(parseElectiveTopicItem);

  const otherDuties = readStructuredArray(
    value,
    'otherDuties',
    educationPlanMaximumOtherDuties,
  ).map(parseOtherDuty);

  return {
    schemaVersion: 'PL3/v1',
    distribution,
    electiveTopics,
    otherDuties,
  };
}

function validatePlanId(id: string): string {
  if (!uuidPattern.test(id)) {
    throw new EducationPlanNotFoundError();
  }

  return id;
}

function getOwnerScope(principal: AuthenticatedPrincipal): EducationPlanOwnerScope {
  return {
    schoolUnitId: principal.schoolUnitId,
    ownerMembershipId: principal.schoolUnitMembershipId,
  };
}

export class EducationPlanService {
  constructor(
    private readonly educationPlanRepository: EducationPlanRepository,
    private readonly documentTextExtractor: EducationPlanDocumentTextExtractor,
    private readonly now: () => Date = () => new Date(),
  ) {}

  async create(principal: AuthenticatedPrincipal, request: unknown): Promise<EducationPlan> {
    const input = parseCreateRequest(request);

    return await this.educationPlanRepository.create({
      ...getOwnerScope(principal),
      title: input.title,
      academicYear: input.academicYear,
      subjectName: input.subjectName,
      gradeLevel: input.gradeLevel,
      createdAt: this.now(),
    });
  }

  async list(principal: AuthenticatedPrincipal): Promise<readonly EducationPlan[]> {
    return await this.educationPlanRepository.listByOwner(getOwnerScope(principal));
  }

  async updateSummary(
    principal: AuthenticatedPrincipal,
    id: string,
    request: unknown,
  ): Promise<EducationPlan> {
    const input = parseCreateRequest(request);

    const plan = await this.educationPlanRepository.updateSummary({
      ...getOwnerScope(principal),
      id: validatePlanId(id),
      title: input.title,
      academicYear: input.academicYear,
      subjectName: input.subjectName,
      gradeLevel: input.gradeLevel,
      updatedAt: this.now(),
    });

    if (plan === null) {
      throw new EducationPlanNotFoundError();
    }

    return plan;
  }

  async deleteDraft(principal: AuthenticatedPrincipal, id: string): Promise<void> {
    const deleted = await this.educationPlanRepository.deleteDraft({
      ...getOwnerScope(principal),
      id: validatePlanId(id),
    });

    if (!deleted) {
      throw new EducationPlanNotFoundError();
    }
  }

  async getById(principal: AuthenticatedPrincipal, id: string): Promise<EducationPlanDetail> {
    const plan = await this.educationPlanRepository.readById({
      ...getOwnerScope(principal),
      id: validatePlanId(id),
    });

    if (plan === null) {
      throw new EducationPlanNotFoundError();
    }

    return plan;
  }

  async updateContent(
    principal: AuthenticatedPrincipal,
    id: string,
    request: unknown,
  ): Promise<EducationPlanDetail> {
    const input = parseUpdateContentRequest(request);

    const plan = await this.educationPlanRepository.updateContent({
      ...getOwnerScope(principal),
      id: validatePlanId(id),
      contentText: input.contentText,
      updatedAt: this.now(),
    });

    if (plan === null) {
      throw new EducationPlanNotFoundError();
    }

    return plan;
  }

  async updateAdministrativeMetadata(
    principal: AuthenticatedPrincipal,
    id: string,
    request: unknown,
  ): Promise<EducationPlanDetail> {
    const metadata = parseAdministrativeMetadataRequest(request);

    if (this.educationPlanRepository.updateAdministrativeMetadata === undefined) {
      throw new Error('Education Plan administrative metadata repository is unavailable.');
    }

    const plan = await this.educationPlanRepository.updateAdministrativeMetadata({
      ...getOwnerScope(principal),
      id: validatePlanId(id),
      subjectGroupName: metadata.subjectGroupName,
      signingPlace: metadata.signingPlace,
      signingDate: metadata.signingDate,
      updatedAt: this.now(),
    });

    if (plan === null) {
      throw new EducationPlanNotFoundError();
    }

    return plan;
  }
  async updateConditions(
    principal: AuthenticatedPrincipal,
    id: string,
    request: unknown,
  ): Promise<EducationPlanDetail> {
    const conditions = parseConditionsRequest(request);

    const plan = await this.educationPlanRepository.updateConditions({
      ...getOwnerScope(principal),
      id: validatePlanId(id),
      conditions,
      updatedAt: this.now(),
    });

    if (plan === null) {
      throw new EducationPlanNotFoundError();
    }

    return plan;
  }

  async getStructuredContent(
    principal: AuthenticatedPrincipal,
    id: string,
  ): Promise<EducationPlanStructuredContentSnapshot> {
    const snapshot = await this.educationPlanRepository.readStructuredContent({
      ...getOwnerScope(principal),
      id: validatePlanId(id),
    });

    if (snapshot === null) {
      throw new EducationPlanNotFoundError();
    }

    return snapshot;
  }

  async updateStructuredContent(
    principal: AuthenticatedPrincipal,
    id: string,
    request: unknown,
  ): Promise<EducationPlanStructuredContentSnapshot> {
    const structuredContent = parseStructuredContentRequest(request);

    const snapshot = await this.educationPlanRepository.updateStructuredContent({
      ...getOwnerScope(principal),
      id: validatePlanId(id),
      structuredContent,
      updatedAt: this.now(),
    });

    if (snapshot === null) {
      throw new EducationPlanNotFoundError();
    }

    return snapshot;
  }

  private validateDocxDocument(document: EducationPlanDocumentSource): void {
    if (
      document.size <= 0 ||
      document.size > educationPlanDocxMaximumFileSize ||
      document.bytes.byteLength !== document.size ||
      !document.fileName.toLowerCase().endsWith('.docx')
    ) {
      throw new EducationPlanDocumentImportError();
    }
  }

  private createDocxFingerprint(document: EducationPlanDocumentSource): string {
    return createHash('sha256').update(document.bytes).digest('hex');
  }

  private async requireEmptyDraftDocxTarget(
    principal: AuthenticatedPrincipal,
    id: string,
  ): Promise<void> {
    const scope = {
      ...getOwnerScope(principal),
      id: validatePlanId(id),
    };

    const [plan, structuredSnapshot] = await Promise.all([
      this.educationPlanRepository.readById(scope),
      this.educationPlanRepository.readStructuredContent(scope),
    ]);

    if (plan === null || structuredSnapshot === null) {
      throw new EducationPlanNotFoundError();
    }

    if (
      plan.status !== 'DRAFT' ||
      structuredSnapshot.planStatus !== 'DRAFT' ||
      (plan.contentText !== null && plan.contentText.trim().length > 0) ||
      structuredSnapshot.structuredContent !== null
    ) {
      throw new EducationPlanDocumentImportTargetNotEmptyError();
    }
  }

  private async extractDocxProjection(document: EducationPlanDocumentSource): Promise<{
    readonly contentText: string;
    readonly structuredContent: UpdateEducationPlanStructuredContentRequest;
  }> {
    let extraction: Awaited<ReturnType<EducationPlanDocumentTextExtractor['extract']>>;

    try {
      extraction = await this.documentTextExtractor.extract(document);
    } catch {
      throw new EducationPlanDocumentImportError();
    }

    try {
      const content = parseUpdateContentRequest({
        contentText: extraction.contentText,
      });

      if (extraction.structuredContent === null) {
        throw new EducationPlanDocumentImportError();
      }

      return {
        contentText: content.contentText,
        structuredContent: parseStructuredContentRequest(extraction.structuredContent),
      };
    } catch (error: unknown) {
      if (
        error instanceof EducationPlanValidationError ||
        error instanceof EducationPlanDocumentImportError
      ) {
        throw new EducationPlanDocumentImportError();
      }

      throw error;
    }
  }

  async previewDocx(
    principal: AuthenticatedPrincipal,
    id: string,
    document: EducationPlanDocumentSource,
  ): Promise<EducationPlanDocxImportPreview> {
    this.validateDocxDocument(document);
    await this.requireEmptyDraftDocxTarget(principal, id);

    const projection = await this.extractDocxProjection(document);

    return {
      fileName: document.fileName,
      fileSize: document.size,
      previewFingerprint: this.createDocxFingerprint(document),
      structuredContent: projection.structuredContent,
      distributionCount: projection.structuredContent.distribution.length,
      totalPeriods: [
        ...projection.structuredContent.distribution,
        ...projection.structuredContent.electiveTopics,
      ].reduce((sum, item) => sum + item.periods, 0),
      electiveTopicCount: projection.structuredContent.electiveTopics.length,
      otherDutyCount: projection.structuredContent.otherDuties.length,
    };
  }

  async confirmDocx(
    principal: AuthenticatedPrincipal,
    id: string,
    document: EducationPlanDocumentSource,
    previewFingerprint: string,
  ): Promise<EducationPlanDetail> {
    this.validateDocxDocument(document);

    if (
      !/^[0-9a-f]{64}$/.test(previewFingerprint) ||
      this.createDocxFingerprint(document) !== previewFingerprint
    ) {
      throw new EducationPlanDocumentPreviewMismatchError();
    }

    await this.requireEmptyDraftDocxTarget(principal, id);
    const projection = await this.extractDocxProjection(document);

    const plan = await this.educationPlanRepository.updateImportedDocument({
      ...getOwnerScope(principal),
      id: validatePlanId(id),
      contentText: projection.contentText,
      structuredContent: projection.structuredContent,
      updatedAt: this.now(),
    });

    if (plan === null) {
      throw new EducationPlanDocumentImportTargetNotEmptyError();
    }

    return plan;
  }
}
