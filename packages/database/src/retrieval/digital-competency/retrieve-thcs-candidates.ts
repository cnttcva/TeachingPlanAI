import { and, eq } from 'drizzle-orm';

import {
  canonicalThcsDigitalCompetencySourceSha256,
  thcsDigitalCompetencyFrameworkCode,
} from '../../importers/digital-competency/import-thcs-framework.js';
import type { Database } from '../../client.js';
import {
  digitalCompetencyComponents,
  digitalCompetencyDomains,
  digitalCompetencyFrameworks,
  digitalCompetencyFrameworkVersions,
  digitalCompetencyIndicatorVersions,
  type DigitalCompetencyComponentMappingMetadata,
} from '../../schema/digital-competency/catalog.js';

export type ThcsDigitalCompetencyProficiencyLevel = 'TC1' | 'TC2';

export type ThcsDigitalCompetencyGradeBand = '6-7' | '8-9';

export interface ThcsDigitalCompetencyRetrievalConditions {
  readonly internetAccess: 'NONE' | 'LIMITED' | 'STABLE';

  readonly studentDeviceAccess: 'NONE' | 'SHARED' | 'MOST_STUDENTS' | 'ONE_TO_ONE';

  readonly teacherDeviceAvailable: boolean;
  readonly classroomDisplayAvailable: boolean;
  readonly computerLabAvailable: boolean;

  readonly studentDigitalReadiness: 'LOW' | 'MIXED' | 'ADEQUATE' | 'HIGH';

  readonly classSize: number | null;
  readonly additionalNotes: string;
}

export interface RetrieveThcsDigitalCompetencyCandidatesInput {
  readonly subjectName: string;
  readonly gradeLevel: number;
  readonly contentText: string;
  readonly conditions: ThcsDigitalCompetencyRetrievalConditions;
  readonly maxCandidates?: number;
}

export interface ThcsDigitalCompetencyIndicatorCandidate {
  readonly code: string;
  readonly description: string;
  readonly gradeBand: ThcsDigitalCompetencyGradeBand;
  readonly proficiencyLevel: ThcsDigitalCompetencyProficiencyLevel;
  readonly sourceReference: string;
}

export interface ThcsDigitalCompetencyComponentCandidate {
  readonly digitalCompetencyComponentId: string;

  readonly domainCode: string;
  readonly domainName: string;

  readonly componentCode: string;
  readonly componentName: string;

  readonly score: number;

  readonly matchedKeywords: readonly string[];
  readonly subjectPriorityMatched: boolean;

  readonly matchedRequiredConditions: readonly string[];
  readonly requiredConditions: readonly string[];

  readonly exclusionCases: readonly string[];
  readonly suggestedEvidence: readonly string[];

  readonly representativeExample: string;
  readonly sourceReference: string;

  readonly indicators: readonly ThcsDigitalCompetencyIndicatorCandidate[];
}

export interface RetrieveThcsDigitalCompetencyCandidatesResult {
  readonly status: 'CANDIDATES_FOUND' | 'INSUFFICIENT_BASIS';

  readonly frameworkVersion: '1.0';
  readonly sourceSha256: string;

  readonly gradeBand: ThcsDigitalCompetencyGradeBand;
  readonly proficiencyLevel: ThcsDigitalCompetencyProficiencyLevel;

  readonly mappingRules: readonly string[];

  readonly candidates: readonly ThcsDigitalCompetencyComponentCandidate[];
}

export interface RetrieveThcsDigitalCompetencyCandidateContext {
  readonly contextId: string;
  readonly contentText: string;
}

export interface RetrieveThcsDigitalCompetencyCandidatesBatchInput {
  readonly subjectName: string;
  readonly gradeLevel: number;
  readonly conditions: ThcsDigitalCompetencyRetrievalConditions;
  readonly contexts: readonly RetrieveThcsDigitalCompetencyCandidateContext[];
}

export interface RetrieveThcsDigitalCompetencyCandidatesBatchContextResult {
  readonly contextId: string;
  readonly status: 'CANDIDATES_FOUND' | 'INSUFFICIENT_BASIS';
  readonly candidates: readonly ThcsDigitalCompetencyComponentCandidate[];
}

export interface RetrieveThcsDigitalCompetencyCandidatesBatchResult {
  readonly frameworkVersion: '1.0';
  readonly sourceSha256: string;
  readonly gradeBand: ThcsDigitalCompetencyGradeBand;
  readonly proficiencyLevel: ThcsDigitalCompetencyProficiencyLevel;
  readonly mappingRules: readonly string[];
  readonly contexts: readonly RetrieveThcsDigitalCompetencyCandidatesBatchContextResult[];
}
interface RetrievalProfile {
  readonly gradeBand: ThcsDigitalCompetencyGradeBand;
  readonly proficiencyLevel: ThcsDigitalCompetencyProficiencyLevel;
  readonly expectedIndicatorCount: number;
}

interface ComponentCatalogRow {
  readonly id: string;
  readonly componentCode: string;
  readonly componentName: string;
  readonly domainCode: string;
  readonly domainName: string;
  readonly mappingMetadata: DigitalCompetencyComponentMappingMetadata;
}

interface IndicatorCatalogRow {
  readonly componentId: string;
  readonly code: string;
  readonly description: string;
  readonly gradeBand: string;
  readonly proficiencyLevel: string;
  readonly sourceReference: string;
}

function normalizeSearchText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function containsNormalizedPhrase(normalizedCorpus: string, phrase: string): boolean {
  const normalizedPhrase = normalizeSearchText(phrase);

  if (normalizedPhrase.length < 2 || normalizedCorpus.length === 0) {
    return false;
  }

  return (
    ` ${normalizedCorpus} `.includes(` ${normalizedPhrase} `) ||
    normalizedCorpus === normalizedPhrase
  );
}

function uniqueOriginalStrings(values: readonly string[]): readonly string[] {
  const result = new Map<string, string>();

  for (const value of values) {
    const normalized = normalizeSearchText(value);

    if (normalized.length > 0 && !result.has(normalized)) {
      result.set(normalized, value);
    }
  }

  return [...result.values()];
}

function findMatchedPhrases(
  normalizedCorpus: string,
  values: readonly string[],
): readonly string[] {
  return uniqueOriginalStrings(values).filter((value) =>
    containsNormalizedPhrase(normalizedCorpus, value),
  );
}

const digitalInteractionAnchorPhrases = [
  'công nghệ số',
  'công cụ số',
  'môi trường số',
  'nền tảng số',
  'nền tảng trực tuyến',
  'trực tuyến',
  'ứng dụng số',
  'ứng dụng trực tuyến',
  'thư điện tử',
  'email',
  'nhắn tin',
  'tin nhắn',
  'chat',
  'họp trực tuyến',
  'mạng xã hội',
] as const;

export function hasDigitalInteractionEvidenceAnchor(value: string): boolean {
  const normalized = normalizeSearchText(value);

  return digitalInteractionAnchorPhrases.some((anchor) =>
    containsNormalizedPhrase(normalized, anchor),
  );
}
function subjectMatchesPriority(subjectName: string, prioritySubjects: readonly string[]): boolean {
  const normalizedSubject = normalizeSearchText(subjectName);

  if (normalizedSubject.length === 0) {
    return false;
  }

  return prioritySubjects.some((prioritySubject) => {
    const normalizedPriority = normalizeSearchText(prioritySubject);

    if (normalizedPriority.length === 0) {
      return false;
    }

    return (
      normalizedSubject === normalizedPriority ||
      normalizedSubject.includes(normalizedPriority) ||
      normalizedPriority.includes(normalizedSubject)
    );
  });
}

function includesAnyPhrase(normalizedText: string, phrases: readonly string[]): boolean {
  return phrases.some((phrase) => containsNormalizedPhrase(normalizedText, phrase));
}

function findUnmetInfrastructureRequirements(
  metadata: DigitalCompetencyComponentMappingMetadata,
  conditions: ThcsDigitalCompetencyRetrievalConditions,
): readonly string[] {
  const normalizedRequirements = normalizeSearchText(metadata.requiredConditions.join(' '));

  const unmet = new Set<string>();

  const onlineRequirementPhrases = [
    'internet',
    'truc tuyen',
    'mang internet',
    'trang web',
    'website',
  ];

  if (
    conditions.internetAccess === 'NONE' &&
    includesAnyPhrase(normalizedRequirements, onlineRequirementPhrases)
  ) {
    unmet.add('Cần kết nối Internet nhưng điều kiện hiện tại khai báo không có Internet.');
  }

  const studentDeviceRequirementPhrases = [
    'thiet bi so',
    'may tinh',
    'dien thoai',
    'may tinh bang',
    'tablet',
  ];

  if (
    conditions.studentDeviceAccess === 'NONE' &&
    !conditions.computerLabAvailable &&
    includesAnyPhrase(normalizedRequirements, studentDeviceRequirementPhrases)
  ) {
    unmet.add('Cần thiết bị số cho học sinh nhưng hiện không có thiết bị học sinh hoặc phòng máy.');
  }

  if (
    !conditions.computerLabAvailable &&
    includesAnyPhrase(normalizedRequirements, ['phong may', 'phong may tinh'])
  ) {
    unmet.add('Yêu cầu phòng máy nhưng điều kiện hiện tại không có phòng máy.');
  }

  if (
    !conditions.classroomDisplayAvailable &&
    includesAnyPhrase(normalizedRequirements, ['may chieu', 'man hinh', 'trinh chieu'])
  ) {
    unmet.add('Yêu cầu phương tiện trình chiếu nhưng lớp học không có máy chiếu hoặc màn hình.');
  }

  return [...unmet.values()];
}

function getRetrievalProfile(gradeLevel: number): RetrievalProfile {
  if (!Number.isInteger(gradeLevel)) {
    throw new Error('THCS Digital Competency retrieval requires an integer grade level.');
  }

  if (gradeLevel === 6 || gradeLevel === 7) {
    return {
      gradeBand: '6-7',
      proficiencyLevel: 'TC1',
      expectedIndicatorCount: 54,
    };
  }

  if (gradeLevel === 8 || gradeLevel === 9) {
    return {
      gradeBand: '8-9',
      proficiencyLevel: 'TC2',
      expectedIndicatorCount: 55,
    };
  }

  throw new Error('Canonical THCS Digital Competency retrieval only supports grades 6 through 9.');
}

function validateInput(input: RetrieveThcsDigitalCompetencyCandidatesInput): number {
  if (input.subjectName.trim().length === 0 || input.contentText.trim().length === 0) {
    throw new Error(
      'THCS Digital Competency retrieval requires subject name and Education Plan content.',
    );
  }

  if (
    input.conditions.classSize !== null &&
    (!Number.isInteger(input.conditions.classSize) ||
      input.conditions.classSize < 1 ||
      input.conditions.classSize > 200)
  ) {
    throw new Error('THCS Digital Competency retrieval class size is invalid.');
  }

  const maxCandidates = input.maxCandidates ?? 8;

  if (!Number.isInteger(maxCandidates) || maxCandidates < 1 || maxCandidates > 12) {
    throw new Error('THCS Digital Competency maxCandidates must be an integer from 1 through 12.');
  }

  return maxCandidates;
}

interface LoadedThcsDigitalCompetencyCatalog {
  readonly profile: RetrievalProfile;
  readonly mappingRules: readonly string[];
  readonly componentRows: readonly ComponentCatalogRow[];
  readonly indicatorsByComponent: ReadonlyMap<
    string,
    readonly ThcsDigitalCompetencyIndicatorCandidate[]
  >;
}

interface EvaluateThcsDigitalCompetencyContextInput {
  readonly subjectName: string;
  readonly contentText: string;
  readonly conditions: ThcsDigitalCompetencyRetrievalConditions;
}

function validateBatchInput(input: RetrieveThcsDigitalCompetencyCandidatesBatchInput): void {
  if (input.subjectName.trim().length === 0) {
    throw new Error('THCS Digital Competency batch retrieval requires subject name.');
  }

  getRetrievalProfile(input.gradeLevel);

  if (
    input.conditions.classSize !== null &&
    (!Number.isInteger(input.conditions.classSize) ||
      input.conditions.classSize < 1 ||
      input.conditions.classSize > 200)
  ) {
    throw new Error('THCS Digital Competency retrieval class size is invalid.');
  }

  if (input.contexts.length === 0) {
    throw new Error('THCS Digital Competency batch retrieval requires at least one context.');
  }

  const contextIds = new Set<string>();

  for (const context of input.contexts) {
    if (context.contextId.trim().length === 0 || context.contentText.trim().length === 0) {
      throw new Error('THCS Digital Competency batch contexts require id and canonical content.');
    }

    if (contextIds.has(context.contextId)) {
      throw new Error(`Duplicate THCS Digital Competency batch context id: ${context.contextId}.`);
    }

    contextIds.add(context.contextId);
  }
}

async function loadThcsDigitalCompetencyCatalog(
  database: Database,
  gradeLevel: number,
): Promise<LoadedThcsDigitalCompetencyCatalog> {
  const profile = getRetrievalProfile(gradeLevel);

  const activeVersionRows = await database
    .select({
      frameworkVersionId: digitalCompetencyFrameworkVersions.id,

      version: digitalCompetencyFrameworkVersions.version,

      status: digitalCompetencyFrameworkVersions.status,

      sourceSha256: digitalCompetencyFrameworkVersions.sourceSha256,

      expectedComponentCount: digitalCompetencyFrameworkVersions.expectedComponentCount,

      expectedIndicatorCount: digitalCompetencyFrameworkVersions.expectedIndicatorCount,

      mappingRules: digitalCompetencyFrameworkVersions.mappingRules,
    })
    .from(digitalCompetencyFrameworkVersions)
    .innerJoin(
      digitalCompetencyFrameworks,
      eq(digitalCompetencyFrameworkVersions.frameworkId, digitalCompetencyFrameworks.id),
    )
    .where(
      and(
        eq(digitalCompetencyFrameworks.code, thcsDigitalCompetencyFrameworkCode),
        eq(digitalCompetencyFrameworkVersions.version, '1.0'),
        eq(digitalCompetencyFrameworkVersions.status, 'ACTIVE'),
      ),
    )
    .limit(2);

  if (activeVersionRows.length !== 1) {
    throw new Error(
      'Exactly one ACTIVE canonical THCS Digital Competency framework version 1.0 is required.',
    );
  }

  const activeVersion = activeVersionRows[0];

  if (
    activeVersion === undefined ||
    activeVersion.sourceSha256 !== canonicalThcsDigitalCompetencySourceSha256 ||
    activeVersion.expectedComponentCount !== 24 ||
    activeVersion.expectedIndicatorCount !== 109 ||
    activeVersion.mappingRules.length !== 10
  ) {
    throw new Error('ACTIVE THCS Digital Competency framework version is not canonical.');
  }

  const componentRows: readonly ComponentCatalogRow[] = await database
    .select({
      id: digitalCompetencyComponents.id,

      componentCode: digitalCompetencyComponents.code,

      componentName: digitalCompetencyComponents.name,

      domainCode: digitalCompetencyDomains.code,

      domainName: digitalCompetencyDomains.name,

      mappingMetadata: digitalCompetencyComponents.mappingMetadata,
    })
    .from(digitalCompetencyComponents)
    .innerJoin(
      digitalCompetencyDomains,
      eq(digitalCompetencyComponents.domainId, digitalCompetencyDomains.id),
    )
    .where(eq(digitalCompetencyComponents.frameworkVersionId, activeVersion.frameworkVersionId));

  if (componentRows.length !== 24) {
    throw new Error('ACTIVE THCS Digital Competency framework must contain exactly 24 components.');
  }

  const indicatorRows: readonly IndicatorCatalogRow[] = await database
    .select({
      componentId: digitalCompetencyIndicatorVersions.componentId,

      code: digitalCompetencyIndicatorVersions.code,

      description: digitalCompetencyIndicatorVersions.description,

      gradeBand: digitalCompetencyIndicatorVersions.gradeBand,

      proficiencyLevel: digitalCompetencyIndicatorVersions.proficiencyLevel,

      sourceReference: digitalCompetencyIndicatorVersions.sourceReference,
    })
    .from(digitalCompetencyIndicatorVersions)
    .where(
      and(
        eq(digitalCompetencyIndicatorVersions.frameworkVersionId, activeVersion.frameworkVersionId),
        eq(digitalCompetencyIndicatorVersions.gradeBand, profile.gradeBand),
        eq(digitalCompetencyIndicatorVersions.proficiencyLevel, profile.proficiencyLevel),
      ),
    );

  if (indicatorRows.length !== profile.expectedIndicatorCount) {
    throw new Error(
      `ACTIVE THCS Digital Competency ${profile.proficiencyLevel} catalog count is inconsistent.`,
    );
  }

  const indicatorsByComponent = new Map<string, ThcsDigitalCompetencyIndicatorCandidate[]>();

  for (const indicator of indicatorRows) {
    const current = indicatorsByComponent.get(indicator.componentId) ?? [];

    current.push({
      code: indicator.code,

      description: indicator.description,

      gradeBand: profile.gradeBand,

      proficiencyLevel: profile.proficiencyLevel,

      sourceReference: indicator.sourceReference,
    });

    indicatorsByComponent.set(indicator.componentId, current);
  }

  return {
    profile,
    mappingRules: activeVersion.mappingRules,
    componentRows,
    indicatorsByComponent,
  };
}

export function buildThcsDigitalCompetencyRelationCorpus(contentText: string): string {
  return normalizeSearchText(contentText);
}

export function findThcsDigitalCompetencyRelationTriggerMatches(
  contentText: string,
  triggerKeywords: readonly string[],
): readonly string[] {
  return findMatchedPhrases(buildThcsDigitalCompetencyRelationCorpus(contentText), triggerKeywords);
}

function evaluateThcsDigitalCompetencyCandidatesAgainstCatalog(
  catalog: LoadedThcsDigitalCompetencyCatalog,
  input: EvaluateThcsDigitalCompetencyContextInput,
  maxCandidates: number | null,
): readonly ThcsDigitalCompetencyComponentCandidate[] {
  const normalizedContextCorpus = normalizeSearchText(
    [input.subjectName, input.contentText, input.conditions.additionalNotes].join(' '),
  );

  const candidates: ThcsDigitalCompetencyComponentCandidate[] = [];

  for (const component of catalog.componentRows) {
    const metadata = component.mappingMetadata;

    const triggerKeywords = uniqueOriginalStrings([
      ...metadata.triggerKeywords,
      ...metadata.triggerKeywordsAscii,
    ]);

    const matchedKeywords = findThcsDigitalCompetencyRelationTriggerMatches(
      input.contentText,
      triggerKeywords,
    );

    if (matchedKeywords.length === 0) {
      continue;
    }

    if (
      component.componentCode === '2.1' &&
      !hasDigitalInteractionEvidenceAnchor(input.contentText)
    ) {
      continue;
    }

    const matchedExclusions = findMatchedPhrases(normalizedContextCorpus, metadata.exclusionCases);

    if (matchedExclusions.length > 0) {
      continue;
    }

    const unmetInfrastructureRequirements = findUnmetInfrastructureRequirements(
      metadata,
      input.conditions,
    );

    if (unmetInfrastructureRequirements.length > 0) {
      continue;
    }

    const indicators = catalog.indicatorsByComponent.get(component.id) ?? [];

    if (indicators.length === 0) {
      continue;
    }

    const matchedRequiredConditions = findMatchedPhrases(
      normalizedContextCorpus,
      metadata.requiredConditions,
    );

    const subjectPriorityMatched = subjectMatchesPriority(
      input.subjectName,
      metadata.prioritySubjects,
    );

    const score =
      matchedKeywords.length * 10 +
      (subjectPriorityMatched ? 3 : 0) +
      Math.min(matchedRequiredConditions.length, 3);

    candidates.push({
      digitalCompetencyComponentId: component.id,

      domainCode: component.domainCode,

      domainName: component.domainName,

      componentCode: component.componentCode,

      componentName: component.componentName,

      score,

      matchedKeywords,

      subjectPriorityMatched,

      matchedRequiredConditions,

      requiredConditions: metadata.requiredConditions,

      exclusionCases: metadata.exclusionCases,

      suggestedEvidence: metadata.suggestedEvidence,

      representativeExample: metadata.representativeExample,

      sourceReference: metadata.sourceReference,

      indicators: [...indicators].sort((left, right) =>
        left.code.localeCompare(right.code, 'vi', {
          numeric: true,
        }),
      ),
    });
  }

  candidates.sort((left, right) => {
    if (right.score !== left.score) {
      return right.score - left.score;
    }

    return left.componentCode.localeCompare(right.componentCode, 'vi', {
      numeric: true,
    });
  });

  return maxCandidates === null ? candidates : candidates.slice(0, maxCandidates);
}

export async function retrieveThcsDigitalCompetencyCandidates(
  database: Database,
  input: RetrieveThcsDigitalCompetencyCandidatesInput,
): Promise<RetrieveThcsDigitalCompetencyCandidatesResult> {
  const maxCandidates = validateInput(input);
  const catalog = await loadThcsDigitalCompetencyCatalog(database, input.gradeLevel);
  const selectedCandidates = evaluateThcsDigitalCompetencyCandidatesAgainstCatalog(
    catalog,
    input,
    maxCandidates,
  );

  return {
    status: selectedCandidates.length > 0 ? 'CANDIDATES_FOUND' : 'INSUFFICIENT_BASIS',

    frameworkVersion: '1.0',

    sourceSha256: canonicalThcsDigitalCompetencySourceSha256,

    gradeBand: catalog.profile.gradeBand,

    proficiencyLevel: catalog.profile.proficiencyLevel,

    mappingRules: catalog.mappingRules,

    candidates: selectedCandidates,
  };
}

export async function retrieveThcsDigitalCompetencyCandidatesBatch(
  database: Database,
  input: RetrieveThcsDigitalCompetencyCandidatesBatchInput,
): Promise<RetrieveThcsDigitalCompetencyCandidatesBatchResult> {
  validateBatchInput(input);

  const catalog = await loadThcsDigitalCompetencyCatalog(database, input.gradeLevel);

  const contexts = input.contexts.map((context) => {
    const candidates = evaluateThcsDigitalCompetencyCandidatesAgainstCatalog(
      catalog,
      {
        subjectName: input.subjectName,
        contentText: context.contentText,
        conditions: input.conditions,
      },
      null,
    );

    return {
      contextId: context.contextId,
      status:
        candidates.length > 0 ? ('CANDIDATES_FOUND' as const) : ('INSUFFICIENT_BASIS' as const),
      candidates,
    };
  });

  return {
    frameworkVersion: '1.0',
    sourceSha256: canonicalThcsDigitalCompetencySourceSha256,
    gradeBand: catalog.profile.gradeBand,
    proficiencyLevel: catalog.profile.proficiencyLevel,
    mappingRules: catalog.mappingRules,
    contexts,
  };
}
