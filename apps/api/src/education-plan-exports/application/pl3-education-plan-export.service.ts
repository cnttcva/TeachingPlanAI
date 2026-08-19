import type { AuthenticatedPrincipal } from '../../authentication/application/authenticated-principal';
import type {
  Pl3EducationPlanApprovedAiEducationIntegration,
  Pl3EducationPlanApprovedDigitalIntegration,
  Pl3EducationPlanDocument,
} from './pl3-education-plan-document';
import {
  aiEducationFrameworkVersion,
  findMappedAiEducationRequirement,
} from '../../ai-education-suggestions/application/ai-education-knowledge';
import type {
  Pl3EducationPlanExportAiReviewSuggestionSource,
  Pl3EducationPlanExportRepository,
  Pl3EducationPlanExportReviewSuggestionSource,
  Pl3EducationPlanExportSource,
} from './pl3-education-plan-export.repository-port';

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const pedagogicalTextMaximumLength = 4_000;

type UnknownRecord = Record<string, unknown>;

interface CandidateExportReference {
  readonly componentCode: string;
  readonly componentName: string;
  readonly indicatorCodes: readonly string[];
}

export class Pl3EducationPlanExportNotFoundError extends Error {
  constructor() {
    super('Education Plan export source was not found.');
    this.name = 'Pl3EducationPlanExportNotFoundError';
  }
}

export class Pl3EducationPlanExportNotFinalizedError extends Error {
  constructor() {
    super('Education Plan must be finalized before PL III export.');
    this.name = 'Pl3EducationPlanExportNotFinalizedError';
  }
}

export class Pl3EducationPlanExportInvalidStateError extends Error {
  constructor() {
    super('Finalized Education Plan does not have a valid PL III export state.');
    this.name = 'Pl3EducationPlanExportInvalidStateError';
  }
}

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readCandidateString(
  record: UnknownRecord,
  key: string,
  maximumLength: number,
): string | null {
  const value = record[key];

  if (typeof value !== 'string') {
    return null;
  }

  const normalized = value.trim();

  if (normalized.length === 0 || normalized.length > maximumLength) {
    return null;
  }

  return normalized;
}

function parseCandidateReference(value: unknown): CandidateExportReference | null {
  if (!isRecord(value)) {
    return null;
  }

  const componentCode = readCandidateString(value, 'componentCode', 64);
  const componentName = readCandidateString(value, 'componentName', 500);
  const indicators = value['indicators'];

  if (componentCode === null || componentName === null || !Array.isArray(indicators)) {
    return null;
  }

  const indicatorCodes: string[] = [];

  for (const indicator of indicators) {
    if (!isRecord(indicator)) {
      return null;
    }

    const code = readCandidateString(indicator, 'code', 64);

    if (code === null) {
      return null;
    }

    indicatorCodes.push(code);
  }

  if (indicatorCodes.length === 0) {
    return null;
  }

  return {
    componentCode,
    componentName,
    indicatorCodes,
  };
}

function readPedagogicalText(value: string): string {
  const normalized = value.trim();

  if (normalized.length === 0 || value.length > pedagogicalTextMaximumLength) {
    throw new Pl3EducationPlanExportInvalidStateError();
  }

  return normalized;
}

function mapAcceptedReview(
  source: Pl3EducationPlanExportSource,
  review: Pl3EducationPlanExportReviewSuggestionSource,
): Pl3EducationPlanApprovedDigitalIntegration {
  const structuredContent = source.plan.structuredContent;
  const target = review.target;

  if (
    structuredContent === null ||
    target === null ||
    target.kind !== 'PL3_DISTRIBUTION' ||
    !Number.isSafeInteger(target.distributionIndex) ||
    target.distributionIndex < 0 ||
    target.lessonNameSnapshot.trim().length === 0
  ) {
    throw new Pl3EducationPlanExportInvalidStateError();
  }

  const distributionItem = structuredContent.distribution[target.distributionIndex];

  if (distributionItem === undefined || distributionItem.lessonName !== target.lessonNameSnapshot) {
    throw new Pl3EducationPlanExportInvalidStateError();
  }

  const candidate = parseCandidateReference(review.candidate);

  if (candidate === null) {
    throw new Pl3EducationPlanExportInvalidStateError();
  }

  return {
    distributionIndex: target.distributionIndex,
    lessonName: distributionItem.lessonName,
    componentCode: candidate.componentCode,
    componentName: candidate.componentName,
    indicatorCodes: candidate.indicatorCodes,
    integrationSuggestion: readPedagogicalText(review.integrationSuggestion),
    learningActivity: readPedagogicalText(review.learningActivity),
    studentDigitalAction: readPedagogicalText(review.studentDigitalAction),
    productEvidence: readPedagogicalText(review.productEvidence),
    assessmentSuggestion: readPedagogicalText(review.assessmentSuggestion),
    rationale: readPedagogicalText(review.rationale).replace(/\s*\(SHARED\)\s*/g, ' ').trim(),
  };
}

function mapApprovedDigitalIntegrations(
  source: Pl3EducationPlanExportSource,
): readonly Pl3EducationPlanApprovedDigitalIntegration[] {
  const review = source.digitalReview;

  if (
    source.plan.structuredContent === null ||
    review === null ||
    source.plan.revision < 2 ||
    review.planRevision !== source.plan.revision - 1
  ) {
    throw new Pl3EducationPlanExportInvalidStateError();
  }

  if (review.status === 'INSUFFICIENT_BASIS') {
    if (review.suggestions.length !== 0) {
      throw new Pl3EducationPlanExportInvalidStateError();
    }

    return [];
  }

  if (review.suggestions.length === 0) {
    throw new Pl3EducationPlanExportInvalidStateError();
  }

  const integrations: Pl3EducationPlanApprovedDigitalIntegration[] = [];

  for (const suggestion of review.suggestions) {
    if (suggestion.decision === 'PENDING') {
      throw new Pl3EducationPlanExportInvalidStateError();
    }

    if (suggestion.decision === 'REJECTED') {
      if (suggestion.target !== null) {
        throw new Pl3EducationPlanExportInvalidStateError();
      }

      continue;
    }

    integrations.push(mapAcceptedReview(source, suggestion));
  }

  return integrations;
}

interface AiCandidateExportReference {
  readonly componentCode: 'NLa' | 'NLb' | 'NLc' | 'NLd';
  readonly componentName: string;
  readonly requirementCode: string;
  readonly requirementText: string;
}

function parseAiCandidateReference(value: unknown): AiCandidateExportReference | null {
  if (
    !isRecord(value) ||
    value['kind'] !== 'AI_EDUCATION' ||
    value['frameworkVersion'] !== aiEducationFrameworkVersion
  ) {
    return null;
  }

  const componentCode = readCandidateString(value, 'componentCode', 16);
  const componentName = readCandidateString(value, 'componentName', 500);
  const requirementCode = readCandidateString(value, 'requirementCode', 64);
  const requirementText = readCandidateString(value, 'requirementText', pedagogicalTextMaximumLength);

  if (
    componentCode === null ||
    !['NLa', 'NLb', 'NLc', 'NLd'].includes(componentCode) ||
    componentName === null ||
    requirementCode === null ||
    requirementText === null
  ) {
    return null;
  }

  const canonical = findMappedAiEducationRequirement(requirementCode);

  if (
    canonical === null ||
    canonical.componentCode !== componentCode ||
    canonical.componentName !== componentName ||
    canonical.requirementText !== requirementText
  ) {
    return null;
  }

  return {
    componentCode: componentCode as AiCandidateExportReference['componentCode'],
    componentName,
    requirementCode,
    requirementText,
  };
}

function mapAcceptedAiEducationReview(
  source: Pl3EducationPlanExportSource,
  review: Pl3EducationPlanExportAiReviewSuggestionSource,
): Pl3EducationPlanApprovedAiEducationIntegration {
  const structuredContent = source.plan.structuredContent;
  const target = review.target;

  if (
    structuredContent === null ||
    target === null ||
    target.kind !== 'PL3_DISTRIBUTION' ||
    !Number.isSafeInteger(target.distributionIndex) ||
    target.distributionIndex < 0 ||
    target.lessonNameSnapshot.trim().length === 0
  ) {
    throw new Pl3EducationPlanExportInvalidStateError();
  }

  const distributionItem = structuredContent.distribution[target.distributionIndex];

  if (distributionItem === undefined || distributionItem.lessonName !== target.lessonNameSnapshot) {
    throw new Pl3EducationPlanExportInvalidStateError();
  }

  const candidate = parseAiCandidateReference(review.candidate);

  if (candidate === null || review.safetyEthicsNote === null) {
    throw new Pl3EducationPlanExportInvalidStateError();
  }

  return {
    distributionIndex: target.distributionIndex,
    lessonName: distributionItem.lessonName,
    componentCode: candidate.componentCode,
    componentName: candidate.componentName,
    requirementCode: candidate.requirementCode,
    requirementText: candidate.requirementText,
    integrationSuggestion: readPedagogicalText(review.integrationSuggestion),
    learningActivity: readPedagogicalText(review.learningActivity),
    studentAction: readPedagogicalText(review.studentAction),
    productEvidence: readPedagogicalText(review.productEvidence),
    assessmentSuggestion: readPedagogicalText(review.assessmentSuggestion),
    rationale: readPedagogicalText(review.rationale),
    safetyEthicsNote: readPedagogicalText(review.safetyEthicsNote),
  };
}

function mapApprovedAiEducationIntegrations(
  source: Pl3EducationPlanExportSource,
): readonly Pl3EducationPlanApprovedAiEducationIntegration[] {
  const review = source.aiEducationReview;

  if (
    review === null ||
    source.plan.structuredContent === null ||
    source.plan.revision < 2 ||
    review.planRevision !== source.plan.revision - 1
  ) {
    return [];
  }

  if (
    review.frameworkVersion !== aiEducationFrameworkVersion ||
    review.status === 'INSUFFICIENT_BASIS'
  ) {
    return [];
  }

  const integrations: Pl3EducationPlanApprovedAiEducationIntegration[] = [];

  for (const suggestion of review.suggestions) {
    if (suggestion.decision !== 'ACCEPTED') {
      continue;
    }

    integrations.push(mapAcceptedAiEducationReview(source, suggestion));
  }

  return integrations;
}

function formatAcademicYear(value: string): string {
  const match = /^([0-9]{4})-([0-9]{4})$/.exec(value);

  if (match === null) {
    throw new Pl3EducationPlanExportInvalidStateError();
  }

  return `${match[1]} - ${match[2]}`;
}

function formatSigningDateText(signingDate: string | null | undefined): string {
  if (signingDate === null || signingDate === undefined) {
    throw new Pl3EducationPlanExportInvalidStateError();
  }

  const match = /^([0-9]{4})-([0-9]{2})-([0-9]{2})$/.exec(signingDate);

  const yearText = match?.[1];
  const monthText = match?.[2];
  const dayText = match?.[3];

  if (yearText === undefined || monthText === undefined || dayText === undefined) {
    throw new Pl3EducationPlanExportInvalidStateError();
  }

  const year = Number(yearText);
  const month = Number(monthText);
  const day = Number(dayText);

  const normalized = new Date(Date.UTC(year, month - 1, day));

  if (
    normalized.getUTCFullYear() !== year ||
    normalized.getUTCMonth() + 1 !== month ||
    normalized.getUTCDate() !== day
  ) {
    throw new Pl3EducationPlanExportInvalidStateError();
  }

  return `ngày ${day} tháng ${month} năm ${year}`;
}
export class Pl3EducationPlanExportService {
  constructor(private readonly repository: Pl3EducationPlanExportRepository) {}

  async buildDocument(
    principal: AuthenticatedPrincipal,
    educationPlanId: string,
  ): Promise<Pl3EducationPlanDocument> {
    if (!uuidPattern.test(educationPlanId)) {
      throw new Pl3EducationPlanExportNotFoundError();
    }

    const source = await this.repository.readSource({
      educationPlanId,
      schoolUnitId: principal.schoolUnitId,
      ownerMembershipId: principal.schoolUnitMembershipId,
      userId: principal.userId,
    });

    if (source === null) {
      throw new Pl3EducationPlanExportNotFoundError();
    }

    if (source.plan.status !== 'FINALIZED') {
      throw new Pl3EducationPlanExportNotFinalizedError();
    }

    const structuredContent = source.plan.structuredContent;

    if (structuredContent === null || structuredContent.schemaVersion !== 'PL3/v1') {
      throw new Pl3EducationPlanExportInvalidStateError();
    }

    const subjectGroupName = source.plan.subjectGroupName?.trim() ?? '';
    const signingPlace = source.plan.signingPlace?.trim() ?? '';

    if (subjectGroupName.length === 0 || signingPlace.length === 0) {
      throw new Pl3EducationPlanExportInvalidStateError();
    }

    const signingDateText = formatSigningDateText(source.plan.signingDate);

    return {
      schoolName: source.schoolName,
      subjectGroupName,
      teacherName: source.teacherName,
      subjectName: source.plan.subjectName,
      className: String(source.plan.gradeLevel),
      academicYear: formatAcademicYear(source.plan.academicYear),
      distribution: structuredContent.distribution.map((item) => ({
        lessonName: item.lessonName,
        periods: item.periods,
        timing: item.timing,
        teachingEquipment: item.teachingEquipment,
        teachingLocation: item.teachingLocation,
      })),
      electiveTopics: structuredContent.electiveTopics.map((item) => ({
        topicName: item.topicName,
        periods: item.periods,
        timing: item.timing,
        teachingEquipment: item.teachingEquipment,
        teachingLocation: item.teachingLocation,
      })),
      otherDuties: [...structuredContent.otherDuties],
      approvedDigitalIntegrations: mapApprovedDigitalIntegrations(source),
      approvedAiEducationIntegrations: mapApprovedAiEducationIntegrations(source),
      signingPlace,
      signingDateText,
    };
  }
}
