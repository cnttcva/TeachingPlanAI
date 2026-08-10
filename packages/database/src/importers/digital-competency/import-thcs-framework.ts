import { Buffer } from 'node:buffer';
import { createHash } from 'node:crypto';

import { and, eq, sql } from 'drizzle-orm';

import type { Database } from '../../client.js';
import {
  digitalCompetencyComponents,
  digitalCompetencyDomains,
  digitalCompetencyFrameworks,
  digitalCompetencyFrameworkVersions,
  digitalCompetencyIndicators,
  digitalCompetencyIndicatorVersions,
} from '../../schema/digital-competency/catalog.js';

export const canonicalThcsDigitalCompetencySourceFileName = 'Bo_du_lieu_anh_xa_NLS_THCS_v1.0.json';

export const canonicalThcsDigitalCompetencySourceSha256 =
  '144f34ebf9eac5545e4650dff0621850ae04b37b349d68ffe0aae584b07b507f';

export const thcsDigitalCompetencyFrameworkCode = 'THCS_DIGITAL_COMPETENCY';

interface DatasetMetadata {
  readonly name: string;
  readonly version: string;
  readonly source: string;
}

interface DatasetDomain {
  readonly code: string;
  readonly name: string;
}

interface DatasetIndicator {
  readonly code: string;
  readonly description: string;
}

interface DatasetComponent {
  readonly code: string;
  readonly name: string;
  readonly domain_code: string;
  readonly domain_name: string;
  readonly triggers: readonly string[];
  readonly triggers_normalized: readonly string[];
  readonly required: readonly string[];
  readonly exclusions: readonly string[];
  readonly evidence: readonly string[];
  readonly priority_subjects: readonly string[];
  readonly examples: readonly unknown[];
  readonly tc1_indicators: readonly DatasetIndicator[];
  readonly tc2_indicators: readonly DatasetIndicator[];
}

interface ThcsDigitalCompetencyDataset {
  readonly metadata: DatasetMetadata;
  readonly domains: readonly DatasetDomain[];
  readonly global_mapping_rules: readonly string[];
  readonly competencies: readonly DatasetComponent[];
}

type UnknownRecord = Record<string, unknown>;

export interface ImportThcsDigitalCompetencyFrameworkInput {
  readonly sourceFileName: string;
  readonly sourceBytes: Uint8Array;
  readonly activatedAt?: Date;
}

export interface ImportThcsDigitalCompetencyFrameworkResult {
  readonly mode: 'IMPORTED' | 'ALREADY_CURRENT';
  readonly frameworkId: string;
  readonly frameworkVersionId: string;
  readonly version: string;
  readonly status: 'ACTIVE';
  readonly sourceSha256: string;
  readonly domainCount: 6;
  readonly componentCount: 24;
  readonly tc1IndicatorCount: 54;
  readonly tc2IndicatorCount: 55;
  readonly indicatorCount: 109;
  readonly mappingRuleCount: 10;
}

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function calculateSha256(sourceBytes: Uint8Array): string {
  return createHash('sha256').update(sourceBytes).digest('hex');
}

function readRepresentativeExample(component: DatasetComponent): string {
  const firstExample = component.examples[0];

  if (typeof firstExample === 'string' && firstExample.trim().length > 0) {
    return firstExample.trim();
  }

  if (isRecord(firstExample)) {
    const activity = firstExample['activity'];

    if (typeof activity === 'string' && activity.trim().length > 0) {
      return activity.trim();
    }

    const example = firstExample['example'];

    if (typeof example === 'string' && example.trim().length > 0) {
      return example.trim();
    }
  }

  return component.name;
}

function validateNonEmptyStringArray(value: readonly string[], label: string): void {
  if (
    value.length === 0 ||
    value.some((item) => typeof item !== 'string' || item.trim().length === 0)
  ) {
    throw new Error(`${label} must contain non-empty strings.`);
  }
}

function parseIndicatorSuffix(code: string, level: 'TC1' | 'TC2'): string {
  const suffixPattern = new RegExp(`\\.${level}([a-z]+)$`);
  const suffixMatch = suffixPattern.exec(code);

  if (suffixMatch === null || typeof suffixMatch[1] !== 'string') {
    throw new Error(`Unable to parse indicator suffix: ${code}`);
  }

  return suffixMatch[1];
}

function parseCanonicalDataset(sourceBytes: Uint8Array): ThcsDigitalCompetencyDataset {
  const sourceSha256 = calculateSha256(sourceBytes);

  if (sourceSha256 !== canonicalThcsDigitalCompetencySourceSha256) {
    throw new Error('Digital Competency source SHA256 does not match canonical THCS v1.0.');
  }

  const parsed = JSON.parse(Buffer.from(sourceBytes).toString('utf8')) as unknown;

  if (!isRecord(parsed)) {
    throw new Error('Digital Competency source root must be an object.');
  }

  const dataset = parsed as unknown as ThcsDigitalCompetencyDataset;

  if (
    !isRecord(dataset.metadata) ||
    dataset.metadata.version !== '1.0' ||
    typeof dataset.metadata.name !== 'string' ||
    dataset.metadata.name.trim().length === 0 ||
    typeof dataset.metadata.source !== 'string' ||
    dataset.metadata.source.trim().length === 0
  ) {
    throw new Error('Digital Competency dataset metadata is invalid.');
  }

  if (!Array.isArray(dataset.domains) || dataset.domains.length !== 6) {
    throw new Error('Digital Competency dataset must contain exactly 6 domains.');
  }

  if (!Array.isArray(dataset.global_mapping_rules) || dataset.global_mapping_rules.length !== 10) {
    throw new Error('Digital Competency dataset must contain exactly 10 mapping rules.');
  }

  if (!Array.isArray(dataset.competencies) || dataset.competencies.length !== 24) {
    throw new Error('Digital Competency dataset must contain exactly 24 components.');
  }

  validateNonEmptyStringArray(dataset.global_mapping_rules, 'Global mapping rules');

  const domainNames = new Map<string, string>();

  for (const domain of dataset.domains) {
    if (
      typeof domain.code !== 'string' ||
      domain.code.trim().length === 0 ||
      typeof domain.name !== 'string' ||
      domain.name.trim().length === 0 ||
      domainNames.has(domain.code)
    ) {
      throw new Error(`Digital Competency domain is invalid: ${domain.code}`);
    }

    domainNames.set(domain.code, domain.name);
  }

  if (domainNames.size !== 6) {
    throw new Error('Digital Competency domain codes are not unique.');
  }

  const componentCodes = new Set<string>();
  const indicatorCodes = new Set<string>();

  let tc1IndicatorCount = 0;
  let tc2IndicatorCount = 0;

  for (const component of dataset.competencies) {
    const expectedDomainName = domainNames.get(component.domain_code);

    if (
      typeof component.code !== 'string' ||
      component.code.trim().length === 0 ||
      typeof component.name !== 'string' ||
      component.name.trim().length === 0 ||
      componentCodes.has(component.code) ||
      expectedDomainName === undefined ||
      expectedDomainName !== component.domain_name
    ) {
      throw new Error(`Digital Competency component is invalid: ${component.code}`);
    }

    validateNonEmptyStringArray(component.triggers, `${component.code} triggers`);

    validateNonEmptyStringArray(
      component.triggers_normalized,
      `${component.code} normalized triggers`,
    );

    validateNonEmptyStringArray(component.required, `${component.code} required conditions`);

    validateNonEmptyStringArray(component.exclusions, `${component.code} exclusions`);

    validateNonEmptyStringArray(component.evidence, `${component.code} evidence`);

    validateNonEmptyStringArray(component.priority_subjects, `${component.code} priority subjects`);

    if (!Array.isArray(component.examples) || component.examples.length === 0) {
      throw new Error(
        `Digital Competency component has no representative examples: ${component.code}`,
      );
    }

    componentCodes.add(component.code);

    for (const indicator of component.tc1_indicators) {
      if (
        typeof indicator.code !== 'string' ||
        !indicator.code.startsWith(`${component.code}.TC1`) ||
        !/^[0-9]+\.[0-9]+\.TC1[a-z]+$/.test(indicator.code) ||
        typeof indicator.description !== 'string' ||
        indicator.description.trim().length === 0 ||
        indicatorCodes.has(indicator.code)
      ) {
        throw new Error(`Digital Competency TC1 indicator is invalid: ${indicator.code}`);
      }

      indicatorCodes.add(indicator.code);
      tc1IndicatorCount += 1;
    }

    for (const indicator of component.tc2_indicators) {
      if (
        typeof indicator.code !== 'string' ||
        !indicator.code.startsWith(`${component.code}.TC2`) ||
        !/^[0-9]+\.[0-9]+\.TC2[a-z]+$/.test(indicator.code) ||
        typeof indicator.description !== 'string' ||
        indicator.description.trim().length === 0 ||
        indicatorCodes.has(indicator.code)
      ) {
        throw new Error(`Digital Competency TC2 indicator is invalid: ${indicator.code}`);
      }

      indicatorCodes.add(indicator.code);
      tc2IndicatorCount += 1;
    }
  }

  if (
    componentCodes.size !== 24 ||
    tc1IndicatorCount !== 54 ||
    tc2IndicatorCount !== 55 ||
    indicatorCodes.size !== 109
  ) {
    throw new Error('Canonical Digital Competency dataset does not satisfy 24/54/55/109 counts.');
  }

  return dataset;
}

export async function importThcsDigitalCompetencyFramework(
  database: Database,
  input: ImportThcsDigitalCompetencyFrameworkInput,
): Promise<ImportThcsDigitalCompetencyFrameworkResult> {
  if (input.sourceFileName !== canonicalThcsDigitalCompetencySourceFileName) {
    throw new Error('Digital Competency source file name is not canonical THCS v1.0.');
  }

  const dataset = parseCanonicalDataset(input.sourceBytes);

  const sourceSha256 = calculateSha256(input.sourceBytes);

  const activatedAt = input.activatedAt ?? new Date();

  return await database.transaction(async (transaction) => {
    const frameworkRows = await transaction
      .select()
      .from(digitalCompetencyFrameworks)
      .where(eq(digitalCompetencyFrameworks.code, thcsDigitalCompetencyFrameworkCode))
      .limit(2);

    if (frameworkRows.length > 1) {
      throw new Error('THCS Digital Competency framework matched more than one row.');
    }

    let framework = frameworkRows[0];

    if (framework === undefined) {
      const insertedFrameworkRows = await transaction
        .insert(digitalCompetencyFrameworks)
        .values({
          code: thcsDigitalCompetencyFrameworkCode,
          name: dataset.metadata.name,
        })
        .returning();

      framework = insertedFrameworkRows[0];

      if (framework === undefined) {
        throw new Error('THCS Digital Competency framework creation failed.');
      }
    } else if (framework.name !== dataset.metadata.name) {
      throw new Error(
        'Existing THCS Digital Competency framework name differs from canonical dataset.',
      );
    }

    const versionRows = await transaction
      .select()
      .from(digitalCompetencyFrameworkVersions)
      .where(
        and(
          eq(digitalCompetencyFrameworkVersions.frameworkId, framework.id),
          eq(digitalCompetencyFrameworkVersions.version, dataset.metadata.version),
        ),
      )
      .limit(2);

    if (versionRows.length > 1) {
      throw new Error('THCS Digital Competency framework version matched more than one row.');
    }

    const existingVersion = versionRows[0];

    if (existingVersion !== undefined) {
      if (
        existingVersion.status !== 'ACTIVE' ||
        existingVersion.sourceSha256 !== sourceSha256 ||
        existingVersion.sourceFileName !== input.sourceFileName ||
        existingVersion.expectedComponentCount !== 24 ||
        existingVersion.expectedIndicatorCount !== 109 ||
        existingVersion.mappingRules.length !== 10 ||
        JSON.stringify(existingVersion.mappingRules) !==
          JSON.stringify(dataset.global_mapping_rules)
      ) {
        throw new Error(
          'Existing THCS Digital Competency version differs from canonical v1.0 and will not be overwritten.',
        );
      }

      const domains = await transaction
        .select({
          id: digitalCompetencyDomains.id,
        })
        .from(digitalCompetencyDomains)
        .where(eq(digitalCompetencyDomains.frameworkVersionId, existingVersion.id));

      const components = await transaction
        .select({
          id: digitalCompetencyComponents.id,
        })
        .from(digitalCompetencyComponents)
        .where(eq(digitalCompetencyComponents.frameworkVersionId, existingVersion.id));

      const indicatorVersions = await transaction
        .select({
          proficiencyLevel: digitalCompetencyIndicatorVersions.proficiencyLevel,
          gradeBand: digitalCompetencyIndicatorVersions.gradeBand,
        })
        .from(digitalCompetencyIndicatorVersions)
        .where(eq(digitalCompetencyIndicatorVersions.frameworkVersionId, existingVersion.id));

      const tc1Count = indicatorVersions.filter(
        (row) => row.proficiencyLevel === 'TC1' && row.gradeBand === '6-7',
      ).length;

      const tc2Count = indicatorVersions.filter(
        (row) => row.proficiencyLevel === 'TC2' && row.gradeBand === '8-9',
      ).length;

      if (
        domains.length !== 6 ||
        components.length !== 24 ||
        indicatorVersions.length !== 109 ||
        tc1Count !== 54 ||
        tc2Count !== 55
      ) {
        throw new Error('Existing ACTIVE THCS Digital Competency catalog has inconsistent counts.');
      }

      return {
        mode: 'ALREADY_CURRENT',
        frameworkId: framework.id,
        frameworkVersionId: existingVersion.id,
        version: existingVersion.version,
        status: 'ACTIVE',
        sourceSha256,
        domainCount: 6,
        componentCount: 24,
        tc1IndicatorCount: 54,
        tc2IndicatorCount: 55,
        indicatorCount: 109,
        mappingRuleCount: 10,
      };
    }

    const insertedVersionRows = await transaction
      .insert(digitalCompetencyFrameworkVersions)
      .values({
        frameworkId: framework.id,
        version: dataset.metadata.version,
        status: 'DRAFT',
        expectedComponentCount: 24,
        expectedIndicatorCount: 109,
        sourceFileName: input.sourceFileName,
        sourceSha256,
        mappingRules: dataset.global_mapping_rules,
      })
      .returning();

    const frameworkVersion = insertedVersionRows[0];

    if (frameworkVersion === undefined) {
      throw new Error('THCS Digital Competency framework version creation failed.');
    }

    const domainIdByCode = new Map<string, string>();

    for (let domainIndex = 0; domainIndex < dataset.domains.length; domainIndex += 1) {
      const domain = dataset.domains[domainIndex];

      if (domain === undefined) {
        throw new Error('Unexpected missing Digital Competency domain.');
      }

      const insertedDomainRows = await transaction
        .insert(digitalCompetencyDomains)
        .values({
          frameworkVersionId: frameworkVersion.id,
          code: domain.code,
          name: domain.name,
          sortOrder: domainIndex + 1,
        })
        .returning();

      const insertedDomain = insertedDomainRows[0];

      if (insertedDomain === undefined) {
        throw new Error(`Digital Competency domain creation failed: ${domain.code}`);
      }

      domainIdByCode.set(domain.code, insertedDomain.id);
    }

    const componentIdByCode = new Map<string, string>();

    for (
      let componentIndex = 0;
      componentIndex < dataset.competencies.length;
      componentIndex += 1
    ) {
      const component = dataset.competencies[componentIndex];

      if (component === undefined) {
        throw new Error('Unexpected missing Digital Competency component.');
      }

      const domainId = domainIdByCode.get(component.domain_code);

      if (domainId === undefined) {
        throw new Error(`Component references unknown domain: ${component.code}`);
      }

      const insertedComponentRows = await transaction
        .insert(digitalCompetencyComponents)
        .values({
          frameworkVersionId: frameworkVersion.id,
          domainId,
          code: component.code,
          name: component.name,
          sortOrder: componentIndex + 1,
          mappingMetadata: {
            triggerKeywords: component.triggers,
            triggerKeywordsAscii: component.triggers_normalized,
            requiredConditions: component.required,
            exclusionCases: component.exclusions,
            suggestedEvidence: component.evidence,
            prioritySubjects: component.priority_subjects,
            representativeExample: readRepresentativeExample(component),
            sourceReference: dataset.metadata.source,
          },
        })
        .returning();

      const insertedComponent = insertedComponentRows[0];

      if (insertedComponent === undefined) {
        throw new Error(`Digital Competency component creation failed: ${component.code}`);
      }

      componentIdByCode.set(component.code, insertedComponent.id);
    }

    const existingIndicatorRows = await transaction
      .select()
      .from(digitalCompetencyIndicators)
      .where(eq(digitalCompetencyIndicators.frameworkId, framework.id));

    const indicatorIdByCode = new Map<string, string>(
      existingIndicatorRows.map((indicator) => [indicator.stableCode, indicator.id]),
    );

    for (const component of dataset.competencies) {
      const componentId = componentIdByCode.get(component.code);

      if (componentId === undefined) {
        throw new Error(`Component ID is unavailable: ${component.code}`);
      }

      const indicatorInputs = [
        ...component.tc1_indicators.map((indicator) => ({
          indicator,
          level: 'TC1' as const,
          gradeBand: '6-7',
        })),
        ...component.tc2_indicators.map((indicator) => ({
          indicator,
          level: 'TC2' as const,
          gradeBand: '8-9',
        })),
      ];

      for (const indicatorInput of indicatorInputs) {
        let indicatorId = indicatorIdByCode.get(indicatorInput.indicator.code);

        if (indicatorId === undefined) {
          const insertedIndicatorRows = await transaction
            .insert(digitalCompetencyIndicators)
            .values({
              frameworkId: framework.id,
              stableCode: indicatorInput.indicator.code,
            })
            .returning();

          const insertedIndicator = insertedIndicatorRows[0];

          if (insertedIndicator === undefined) {
            throw new Error(`Indicator creation failed: ${indicatorInput.indicator.code}`);
          }

          indicatorId = insertedIndicator.id;

          indicatorIdByCode.set(indicatorInput.indicator.code, indicatorId);
        }

        await transaction.insert(digitalCompetencyIndicatorVersions).values({
          frameworkVersionId: frameworkVersion.id,
          indicatorId,
          componentId,
          code: indicatorInput.indicator.code,
          gradeBand: indicatorInput.gradeBand,
          proficiencyLevel: indicatorInput.level,
          suffix: parseIndicatorSuffix(indicatorInput.indicator.code, indicatorInput.level),
          description: indicatorInput.indicator.description,
          triggerKeywords: component.triggers,
          sourceReference: dataset.metadata.source,
        });
      }
    }

    const persistedDomains = await transaction
      .select({
        id: digitalCompetencyDomains.id,
      })
      .from(digitalCompetencyDomains)
      .where(eq(digitalCompetencyDomains.frameworkVersionId, frameworkVersion.id));

    const persistedComponents = await transaction
      .select({
        id: digitalCompetencyComponents.id,
      })
      .from(digitalCompetencyComponents)
      .where(eq(digitalCompetencyComponents.frameworkVersionId, frameworkVersion.id));

    const persistedIndicators = await transaction
      .select({
        proficiencyLevel: digitalCompetencyIndicatorVersions.proficiencyLevel,
        gradeBand: digitalCompetencyIndicatorVersions.gradeBand,
      })
      .from(digitalCompetencyIndicatorVersions)
      .where(eq(digitalCompetencyIndicatorVersions.frameworkVersionId, frameworkVersion.id));

    const persistedTc1Count = persistedIndicators.filter(
      (row) => row.proficiencyLevel === 'TC1' && row.gradeBand === '6-7',
    ).length;

    const persistedTc2Count = persistedIndicators.filter(
      (row) => row.proficiencyLevel === 'TC2' && row.gradeBand === '8-9',
    ).length;

    if (
      persistedDomains.length !== 6 ||
      persistedComponents.length !== 24 ||
      persistedIndicators.length !== 109 ||
      persistedTc1Count !== 54 ||
      persistedTc2Count !== 55 ||
      frameworkVersion.mappingRules.length !== 10
    ) {
      throw new Error(
        'THCS Digital Competency activation gate failed because persisted catalog counts are incomplete.',
      );
    }

    const activatedRows = await transaction
      .update(digitalCompetencyFrameworkVersions)
      .set({
        status: 'ACTIVE',
        activatedAt,
        updatedAt: activatedAt,
        revision: sql`${digitalCompetencyFrameworkVersions.revision} + 1`,
      })
      .where(
        and(
          eq(digitalCompetencyFrameworkVersions.id, frameworkVersion.id),
          eq(digitalCompetencyFrameworkVersions.status, 'DRAFT'),
        ),
      )
      .returning();

    const activatedVersion = activatedRows[0];

    if (
      activatedRows.length !== 1 ||
      activatedVersion === undefined ||
      activatedVersion.status !== 'ACTIVE' ||
      activatedVersion.activatedAt === null ||
      activatedVersion.revision !== 2
    ) {
      throw new Error('THCS Digital Competency framework activation failed.');
    }

    return {
      mode: 'IMPORTED',
      frameworkId: framework.id,
      frameworkVersionId: activatedVersion.id,
      version: activatedVersion.version,
      status: 'ACTIVE',
      sourceSha256,
      domainCount: 6,
      componentCount: 24,
      tc1IndicatorCount: 54,
      tc2IndicatorCount: 55,
      indicatorCount: 109,
      mappingRuleCount: 10,
    };
  });
}
