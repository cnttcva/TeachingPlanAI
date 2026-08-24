import { and, asc, eq, sql } from 'drizzle-orm';

import {
  canonicalThcsDigitalCompetencySourceSha256,
  thcsDigitalCompetencyFrameworkCode,
} from '../../importers/digital-competency/import-thcs-framework.js';
import type { Database } from '../../client.js';
import {
  digitalCompetencyComponents,
  digitalCompetencyFrameworks,
  digitalCompetencyFrameworkVersions,
  digitalCompetencyIndicatorVersions,
} from '../../schema/digital-competency/catalog.js';
import {
  educationPlanDigitalCompetencyAssignments,
  type EducationPlanDigitalCompetencyAssignmentRecord,
} from '../../schema/planning/education-plan-digital-competency-assignment.js';
import { educationPlans } from '../../schema/planning/education-plan.js';

type EducationPlanDigitalCompetencyAssignmentQueryExecutor = Pick<Database, 'select'>;
type EducationPlanDigitalCompetencyAssignmentMutationExecutor = Pick<Database, 'select' | 'insert'>;

const digitalCompetencyAssignmentUuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export interface EducationPlanDigitalCompetencyAssignmentOwnerScope {
  readonly educationPlanId: string;
  readonly schoolUnitId: string;
  readonly ownerMembershipId: string;
}

export interface EducationPlanDigitalCompetencyAssignmentGradeProfile {
  readonly gradeBand: '6-7' | '8-9';
  readonly proficiencyLevel: 'TC1' | 'TC2';
}

export interface EducationPlanDigitalCompetencyAssignmentContentInput {
  readonly integrationSuggestion: string;
  readonly learningActivity: string;
  readonly studentDigitalAction: string;
  readonly productEvidence: string;
  readonly assessmentSuggestion: string;
  readonly rationale: string;
  readonly safetyEthicsNote: string | null;
}

export interface EducationPlanDigitalCompetencyAssignmentTargetInput {
  readonly kind: 'PL3_DISTRIBUTION';
  readonly distributionIndex: number;
  readonly lessonNameSnapshot: string;
}

export interface ListActiveEducationPlanDigitalCompetencyAssignmentsResult {
  readonly planRevision: number;
  readonly assignmentPlanRevision: number;
  readonly assignments: readonly EducationPlanDigitalCompetencyAssignmentRecord[];
}

export interface EducationPlanDigitalCompetencyAssignmentManualOption {
  readonly digitalCompetencyComponentId: string;
  readonly componentCode: string;
  readonly componentName: string;
}

export type ListManualEducationPlanDigitalCompetencyAssignmentOptionsResult =
  | {
      readonly kind: 'OK';
      readonly educationPlanId: string;
      readonly planRevision: number;
      readonly frameworkVersion: string;
      readonly gradeBand: '6-7' | '8-9';
      readonly proficiencyLevel: 'TC1' | 'TC2';
      readonly options: readonly EducationPlanDigitalCompetencyAssignmentManualOption[];
    }
  | {
      readonly kind: 'PLAN_NOT_FOUND' | 'PLAN_FINALIZED' | 'UNSUPPORTED_GRADE';
    };

export interface CreateManualEducationPlanDigitalCompetencyAssignmentInput
  extends
    EducationPlanDigitalCompetencyAssignmentOwnerScope,
    EducationPlanDigitalCompetencyAssignmentContentInput {
  readonly expectedPlanRevision: number;
  readonly target: EducationPlanDigitalCompetencyAssignmentTargetInput;
  readonly digitalCompetencyComponentId: string;
  readonly subjectRequirementRefs: readonly string[];
  readonly actorMembershipId: string;
  readonly now: Date;
}

export type CreateManualEducationPlanDigitalCompetencyAssignmentResult =
  | {
      readonly kind: 'OK';
      readonly assignment: EducationPlanDigitalCompetencyAssignmentRecord;
    }
  | {
      readonly kind:
        | 'PLAN_NOT_FOUND'
        | 'PLAN_FINALIZED'
        | 'PLAN_CHANGED'
        | 'TARGET_INVALID'
        | 'COMPONENT_INVALID'
        | 'CONFLICT';
    };

export interface InsertAiAcceptedEducationPlanDigitalCompetencyAssignmentInput extends EducationPlanDigitalCompetencyAssignmentContentInput {
  readonly schoolUnitId: string;
  readonly educationPlanId: string;
  readonly planRevision: number;
  readonly gradeLevel: number;
  readonly target: EducationPlanDigitalCompetencyAssignmentTargetInput;
  readonly digitalCompetencyComponentId: string;
  readonly frameworkVersion: string;
  readonly gradeBand: '6-7' | '8-9';
  readonly proficiencyLevel: 'TC1' | 'TC2';
  readonly subjectRequirementRefs: readonly string[];
  readonly sourceReviewId: string;
  readonly sourceReviewRevision: number;
  readonly actorMembershipId: string;
  readonly now: Date;
}

export type InsertAiAcceptedEducationPlanDigitalCompetencyAssignmentResult =
  | {
      readonly kind: 'OK';
      readonly assignment: EducationPlanDigitalCompetencyAssignmentRecord;
    }
  | {
      readonly kind: 'COMPONENT_INVALID' | 'PROVENANCE_INVALID' | 'CONFLICT';
    };

export interface UpdateEducationPlanDigitalCompetencyAssignmentInput
  extends
    EducationPlanDigitalCompetencyAssignmentOwnerScope,
    EducationPlanDigitalCompetencyAssignmentContentInput {
  readonly assignmentId: string;
  readonly expectedRevision: number;
  readonly actorMembershipId: string;
  readonly now: Date;
}

export interface RemoveEducationPlanDigitalCompetencyAssignmentInput extends EducationPlanDigitalCompetencyAssignmentOwnerScope {
  readonly assignmentId: string;
  readonly expectedRevision: number;
  readonly actorMembershipId: string;
  readonly now: Date;
}

export type MutateEducationPlanDigitalCompetencyAssignmentResult =
  | {
      readonly kind: 'OK';
      readonly assignment: EducationPlanDigitalCompetencyAssignmentRecord;
    }
  | {
      readonly kind:
        | 'PLAN_NOT_FOUND'
        | 'PLAN_FINALIZED'
        | 'PLAN_CHANGED'
        | 'ASSIGNMENT_NOT_FOUND'
        | 'ASSIGNMENT_CHANGED';
    };

interface CanonicalActiveFrameworkVersion {
  readonly id: string;
  readonly version: string;
  readonly sourceSha256: string | null;
  readonly expectedComponentCount: number;
  readonly expectedIndicatorCount: number;
  readonly mappingRules: readonly string[];
}

export function resolveEducationPlanDigitalCompetencyAssignmentPlanRevision(
  status: 'DRAFT' | 'FINALIZED',
  planRevision: number,
): number {
  if (!Number.isSafeInteger(planRevision) || planRevision < 1) {
    throw new Error('Education Plan revision must be a positive safe integer.');
  }

  if (status === 'FINALIZED') {
    if (planRevision < 2) {
      throw new Error('FINALIZED Education Plan revision cannot precede its decision revision.');
    }

    return planRevision - 1;
  }

  return planRevision;
}

export function resolveEducationPlanDigitalCompetencyAssignmentGradeProfile(
  gradeLevel: number,
): EducationPlanDigitalCompetencyAssignmentGradeProfile | null {
  if (!Number.isInteger(gradeLevel)) {
    return null;
  }

  if (gradeLevel === 6 || gradeLevel === 7) {
    return {
      gradeBand: '6-7',
      proficiencyLevel: 'TC1',
    };
  }

  if (gradeLevel === 8 || gradeLevel === 9) {
    return {
      gradeBand: '8-9',
      proficiencyLevel: 'TC2',
    };
  }

  return null;
}

function hasValidSubjectRequirementRefs(values: readonly string[]): boolean {
  if (values.length === 0) {
    return false;
  }

  const seen = new Set<string>();

  for (const value of values) {
    if (value.length === 0 || value !== value.trim() || seen.has(value)) {
      return false;
    }

    seen.add(value);
  }

  return true;
}

function targetMatchesStructuredContent(
  structuredContent: (typeof educationPlans.$inferSelect)['structuredContent'],
  target: EducationPlanDigitalCompetencyAssignmentTargetInput,
): boolean {
  if (
    structuredContent === null ||
    target.kind !== 'PL3_DISTRIBUTION' ||
    !Number.isSafeInteger(target.distributionIndex) ||
    target.distributionIndex < 0 ||
    target.lessonNameSnapshot.trim().length === 0
  ) {
    return false;
  }

  const row = structuredContent.distribution[target.distributionIndex];

  return row !== undefined && row.lessonName === target.lessonNameSnapshot;
}

async function readCanonicalActiveFrameworkVersion(
  database: EducationPlanDigitalCompetencyAssignmentQueryExecutor,
): Promise<CanonicalActiveFrameworkVersion> {
  const rows = await database
    .select({
      id: digitalCompetencyFrameworkVersions.id,
      version: digitalCompetencyFrameworkVersions.version,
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

  if (rows.length !== 1) {
    throw new Error(
      'Exactly one ACTIVE canonical THCS Digital Competency framework version 1.0 is required.',
    );
  }

  const activeVersion = rows[0];

  if (
    activeVersion === undefined ||
    activeVersion.sourceSha256 !== canonicalThcsDigitalCompetencySourceSha256 ||
    activeVersion.expectedComponentCount !== 24 ||
    activeVersion.expectedIndicatorCount !== 109 ||
    activeVersion.mappingRules.length !== 10
  ) {
    throw new Error('ACTIVE THCS Digital Competency framework version is not canonical.');
  }

  return activeVersion;
}

export async function listActiveEducationPlanDigitalCompetencyAssignments(
  database: Database,
  input: EducationPlanDigitalCompetencyAssignmentOwnerScope,
): Promise<ListActiveEducationPlanDigitalCompetencyAssignmentsResult | null> {
  const planRows = await database
    .select({
      id: educationPlans.id,
      status: educationPlans.status,
      revision: educationPlans.revision,
    })
    .from(educationPlans)
    .where(
      and(
        eq(educationPlans.id, input.educationPlanId),
        eq(educationPlans.schoolUnitId, input.schoolUnitId),
        eq(educationPlans.ownerMembershipId, input.ownerMembershipId),
      ),
    )
    .limit(1);

  const plan = planRows[0];

  if (plan === undefined) {
    return null;
  }

  const assignmentPlanRevision = resolveEducationPlanDigitalCompetencyAssignmentPlanRevision(
    plan.status,
    plan.revision,
  );

  const assignments = await database
    .select()
    .from(educationPlanDigitalCompetencyAssignments)
    .where(
      and(
        eq(educationPlanDigitalCompetencyAssignments.schoolUnitId, input.schoolUnitId),
        eq(educationPlanDigitalCompetencyAssignments.educationPlanId, input.educationPlanId),
        eq(educationPlanDigitalCompetencyAssignments.planRevision, assignmentPlanRevision),
        eq(educationPlanDigitalCompetencyAssignments.state, 'ACTIVE'),
      ),
    )
    .orderBy(
      asc(educationPlanDigitalCompetencyAssignments.distributionIndex),
      asc(educationPlanDigitalCompetencyAssignments.componentCodeSnapshot),
      asc(educationPlanDigitalCompetencyAssignments.id),
    );

  return {
    planRevision: plan.revision,
    assignmentPlanRevision,
    assignments,
  };
}

export async function listManualEducationPlanDigitalCompetencyAssignmentOptions(
  database: Database,
  input: EducationPlanDigitalCompetencyAssignmentOwnerScope,
): Promise<ListManualEducationPlanDigitalCompetencyAssignmentOptionsResult> {
  const planRows = await database
    .select({
      status: educationPlans.status,
      revision: educationPlans.revision,
      gradeLevel: educationPlans.gradeLevel,
    })
    .from(educationPlans)
    .where(
      and(
        eq(educationPlans.id, input.educationPlanId),
        eq(educationPlans.schoolUnitId, input.schoolUnitId),
        eq(educationPlans.ownerMembershipId, input.ownerMembershipId),
      ),
    )
    .limit(1);

  const plan = planRows[0];

  if (plan === undefined) {
    return { kind: 'PLAN_NOT_FOUND' };
  }

  if (plan.status === 'FINALIZED') {
    return { kind: 'PLAN_FINALIZED' };
  }

  const profile = resolveEducationPlanDigitalCompetencyAssignmentGradeProfile(plan.gradeLevel);

  if (profile === null) {
    return { kind: 'UNSUPPORTED_GRADE' };
  }

  const activeVersion = await readCanonicalActiveFrameworkVersion(database);

  const options = await database
    .selectDistinct({
      digitalCompetencyComponentId: digitalCompetencyComponents.id,
      componentCode: digitalCompetencyComponents.code,
      componentName: digitalCompetencyComponents.name,
    })
    .from(digitalCompetencyComponents)
    .innerJoin(
      digitalCompetencyIndicatorVersions,
      and(
        eq(digitalCompetencyIndicatorVersions.frameworkVersionId, activeVersion.id),
        eq(digitalCompetencyIndicatorVersions.componentId, digitalCompetencyComponents.id),
        eq(digitalCompetencyIndicatorVersions.gradeBand, profile.gradeBand),
        eq(digitalCompetencyIndicatorVersions.proficiencyLevel, profile.proficiencyLevel),
      ),
    )
    .where(eq(digitalCompetencyComponents.frameworkVersionId, activeVersion.id))
    .orderBy(asc(digitalCompetencyComponents.code), asc(digitalCompetencyComponents.id));

  return {
    kind: 'OK',
    educationPlanId: input.educationPlanId,
    planRevision: plan.revision,
    frameworkVersion: activeVersion.version,
    gradeBand: profile.gradeBand,
    proficiencyLevel: profile.proficiencyLevel,
    options,
  };
}

export interface ResolveActiveDigitalCompetencyComponentInput {
  readonly digitalCompetencyComponentId: string;
  readonly frameworkVersion: string;
  readonly gradeBand: '6-7' | '8-9';
  readonly proficiencyLevel: 'TC1' | 'TC2';
}

export interface ResolvedActiveDigitalCompetencyComponent {
  readonly id: string;
  readonly frameworkVersionId: string;
  readonly frameworkVersion: string;
  readonly componentCode: string;
  readonly componentName: string;
}

export async function resolveActiveDigitalCompetencyComponent(
  database: EducationPlanDigitalCompetencyAssignmentQueryExecutor,
  input: ResolveActiveDigitalCompetencyComponentInput,
): Promise<ResolvedActiveDigitalCompetencyComponent | null> {
  const activeVersion = await readCanonicalActiveFrameworkVersion(database);

  if (activeVersion.version !== input.frameworkVersion) {
    return null;
  }

  const rows = await database
    .select({
      id: digitalCompetencyComponents.id,
      frameworkVersionId: digitalCompetencyComponents.frameworkVersionId,
      frameworkVersion: digitalCompetencyFrameworkVersions.version,
      componentCode: digitalCompetencyComponents.code,
      componentName: digitalCompetencyComponents.name,
    })
    .from(digitalCompetencyComponents)
    .innerJoin(
      digitalCompetencyFrameworkVersions,
      eq(digitalCompetencyFrameworkVersions.id, digitalCompetencyComponents.frameworkVersionId),
    )
    .innerJoin(
      digitalCompetencyIndicatorVersions,
      and(
        eq(digitalCompetencyIndicatorVersions.frameworkVersionId, activeVersion.id),
        eq(digitalCompetencyIndicatorVersions.componentId, digitalCompetencyComponents.id),
        eq(digitalCompetencyIndicatorVersions.gradeBand, input.gradeBand),
        eq(digitalCompetencyIndicatorVersions.proficiencyLevel, input.proficiencyLevel),
      ),
    )
    .where(
      and(
        eq(digitalCompetencyComponents.id, input.digitalCompetencyComponentId),
        eq(digitalCompetencyComponents.frameworkVersionId, activeVersion.id),
      ),
    )
    .limit(1);

  return rows[0] ?? null;
}

export async function insertAiAcceptedEducationPlanDigitalCompetencyAssignment(
  database: EducationPlanDigitalCompetencyAssignmentMutationExecutor,
  input: InsertAiAcceptedEducationPlanDigitalCompetencyAssignmentInput,
): Promise<InsertAiAcceptedEducationPlanDigitalCompetencyAssignmentResult> {
  const profile = resolveEducationPlanDigitalCompetencyAssignmentGradeProfile(input.gradeLevel);

  if (
    !Number.isSafeInteger(input.planRevision) ||
    input.planRevision < 1 ||
    !Number.isSafeInteger(input.sourceReviewRevision) ||
    input.sourceReviewRevision < 1 ||
    !digitalCompetencyAssignmentUuidPattern.test(input.digitalCompetencyComponentId) ||
    !digitalCompetencyAssignmentUuidPattern.test(input.sourceReviewId) ||
    !digitalCompetencyAssignmentUuidPattern.test(input.actorMembershipId) ||
    input.target.kind !== 'PL3_DISTRIBUTION' ||
    !Number.isSafeInteger(input.target.distributionIndex) ||
    input.target.distributionIndex < 0 ||
    input.target.lessonNameSnapshot.trim().length === 0 ||
    input.target.lessonNameSnapshot.length > 500 ||
    profile === null ||
    profile.gradeBand !== input.gradeBand ||
    profile.proficiencyLevel !== input.proficiencyLevel ||
    !hasValidSubjectRequirementRefs(input.subjectRequirementRefs)
  ) {
    return { kind: 'PROVENANCE_INVALID' };
  }

  const component = await resolveActiveDigitalCompetencyComponent(database, {
    digitalCompetencyComponentId: input.digitalCompetencyComponentId,
    frameworkVersion: input.frameworkVersion,
    gradeBand: input.gradeBand,
    proficiencyLevel: input.proficiencyLevel,
  });

  if (component === null) {
    return { kind: 'COMPONENT_INVALID' };
  }

  const insertedRows = await database
    .insert(educationPlanDigitalCompetencyAssignments)
    .values({
      schoolUnitId: input.schoolUnitId,
      educationPlanId: input.educationPlanId,
      planRevision: input.planRevision,
      targetKind: 'PL3_DISTRIBUTION',
      distributionIndex: input.target.distributionIndex,
      lessonNameSnapshot: input.target.lessonNameSnapshot,
      digitalCompetencyComponentId: component.id,
      frameworkVersionSnapshot: component.frameworkVersion,
      gradeBand: input.gradeBand,
      proficiencyLevel: input.proficiencyLevel,
      componentCodeSnapshot: component.componentCode,
      componentNameSnapshot: component.componentName,
      origin: 'AI_ACCEPTED',
      state: 'ACTIVE',
      subjectRequirementRefs: [...input.subjectRequirementRefs],
      sourceReviewId: input.sourceReviewId,
      sourceReviewRevision: input.sourceReviewRevision,
      integrationSuggestion: input.integrationSuggestion,
      learningActivity: input.learningActivity,
      studentDigitalAction: input.studentDigitalAction,
      productEvidence: input.productEvidence,
      assessmentSuggestion: input.assessmentSuggestion,
      rationale: input.rationale,
      safetyEthicsNote: input.safetyEthicsNote,
      createdByMembershipId: input.actorMembershipId,
      updatedByMembershipId: input.actorMembershipId,
      removedByMembershipId: null,
      removedAt: null,
      revision: 1,
      createdAt: input.now,
      updatedAt: input.now,
    })
    .onConflictDoNothing()
    .returning();

  const assignment = insertedRows[0];

  if (assignment === undefined) {
    return { kind: 'CONFLICT' };
  }

  return {
    kind: 'OK',
    assignment,
  };
}

export async function createManualEducationPlanDigitalCompetencyAssignment(
  database: Database,
  input: CreateManualEducationPlanDigitalCompetencyAssignmentInput,
): Promise<CreateManualEducationPlanDigitalCompetencyAssignmentResult> {
  return await database.transaction(async (transaction) => {
    const planRows = await transaction
      .select({
        status: educationPlans.status,
        revision: educationPlans.revision,
        gradeLevel: educationPlans.gradeLevel,
        structuredContent: educationPlans.structuredContent,
      })
      .from(educationPlans)
      .where(
        and(
          eq(educationPlans.id, input.educationPlanId),
          eq(educationPlans.schoolUnitId, input.schoolUnitId),
          eq(educationPlans.ownerMembershipId, input.ownerMembershipId),
        ),
      )
      .limit(1)
      .for('update');

    const plan = planRows[0];

    if (plan === undefined) {
      return { kind: 'PLAN_NOT_FOUND' };
    }

    if (plan.status === 'FINALIZED') {
      return { kind: 'PLAN_FINALIZED' };
    }

    if (plan.revision !== input.expectedPlanRevision) {
      return { kind: 'PLAN_CHANGED' };
    }

    if (!targetMatchesStructuredContent(plan.structuredContent, input.target)) {
      return { kind: 'TARGET_INVALID' };
    }

    const profile = resolveEducationPlanDigitalCompetencyAssignmentGradeProfile(plan.gradeLevel);

    if (profile === null) {
      return { kind: 'COMPONENT_INVALID' };
    }

    const component = await resolveActiveDigitalCompetencyComponent(transaction, {
      digitalCompetencyComponentId: input.digitalCompetencyComponentId,
      frameworkVersion: '1.0',
      gradeBand: profile.gradeBand,
      proficiencyLevel: profile.proficiencyLevel,
    });

    if (component === null) {
      return { kind: 'COMPONENT_INVALID' };
    }

    const insertedRows = await transaction
      .insert(educationPlanDigitalCompetencyAssignments)
      .values({
        schoolUnitId: input.schoolUnitId,
        educationPlanId: input.educationPlanId,
        planRevision: plan.revision,
        targetKind: 'PL3_DISTRIBUTION',
        distributionIndex: input.target.distributionIndex,
        lessonNameSnapshot: input.target.lessonNameSnapshot,
        digitalCompetencyComponentId: component.id,
        frameworkVersionSnapshot: component.frameworkVersion,
        gradeBand: profile.gradeBand,
        proficiencyLevel: profile.proficiencyLevel,
        componentCodeSnapshot: component.componentCode,
        componentNameSnapshot: component.componentName,
        origin: 'TEACHER_MANUAL',
        state: 'ACTIVE',
        subjectRequirementRefs: [...input.subjectRequirementRefs],
        sourceReviewId: null,
        sourceReviewRevision: null,
        integrationSuggestion: input.integrationSuggestion,
        learningActivity: input.learningActivity,
        studentDigitalAction: input.studentDigitalAction,
        productEvidence: input.productEvidence,
        assessmentSuggestion: input.assessmentSuggestion,
        rationale: input.rationale,
        safetyEthicsNote: input.safetyEthicsNote,
        createdByMembershipId: input.actorMembershipId,
        updatedByMembershipId: input.actorMembershipId,
        removedByMembershipId: null,
        removedAt: null,
        revision: 1,
        createdAt: input.now,
        updatedAt: input.now,
      })
      .onConflictDoNothing()
      .returning();

    const assignment = insertedRows[0];

    if (assignment === undefined) {
      return { kind: 'CONFLICT' };
    }

    return {
      kind: 'OK',
      assignment,
    };
  });
}

export async function updateEducationPlanDigitalCompetencyAssignment(
  database: Database,
  input: UpdateEducationPlanDigitalCompetencyAssignmentInput,
): Promise<MutateEducationPlanDigitalCompetencyAssignmentResult> {
  return await database.transaction(async (transaction) => {
    const planRows = await transaction
      .select({
        status: educationPlans.status,
        revision: educationPlans.revision,
      })
      .from(educationPlans)
      .where(
        and(
          eq(educationPlans.id, input.educationPlanId),
          eq(educationPlans.schoolUnitId, input.schoolUnitId),
          eq(educationPlans.ownerMembershipId, input.ownerMembershipId),
        ),
      )
      .limit(1)
      .for('update');

    const plan = planRows[0];

    if (plan === undefined) {
      return { kind: 'PLAN_NOT_FOUND' };
    }

    if (plan.status === 'FINALIZED') {
      return { kind: 'PLAN_FINALIZED' };
    }

    const assignmentRows = await transaction
      .select()
      .from(educationPlanDigitalCompetencyAssignments)
      .where(
        and(
          eq(educationPlanDigitalCompetencyAssignments.id, input.assignmentId),
          eq(educationPlanDigitalCompetencyAssignments.schoolUnitId, input.schoolUnitId),
          eq(educationPlanDigitalCompetencyAssignments.educationPlanId, input.educationPlanId),
        ),
      )
      .limit(1)
      .for('update');

    const assignment = assignmentRows[0];

    if (assignment === undefined || assignment.state !== 'ACTIVE') {
      return { kind: 'ASSIGNMENT_NOT_FOUND' };
    }

    if (assignment.planRevision !== plan.revision) {
      return { kind: 'PLAN_CHANGED' };
    }

    if (assignment.revision !== input.expectedRevision) {
      return { kind: 'ASSIGNMENT_CHANGED' };
    }

    const updatedRows = await transaction
      .update(educationPlanDigitalCompetencyAssignments)
      .set({
        integrationSuggestion: input.integrationSuggestion,
        learningActivity: input.learningActivity,
        studentDigitalAction: input.studentDigitalAction,
        productEvidence: input.productEvidence,
        assessmentSuggestion: input.assessmentSuggestion,
        rationale: input.rationale,
        safetyEthicsNote: input.safetyEthicsNote,
        updatedByMembershipId: input.actorMembershipId,
        revision: sql`${educationPlanDigitalCompetencyAssignments.revision} + 1`,
        updatedAt: input.now,
      })
      .where(
        and(
          eq(educationPlanDigitalCompetencyAssignments.id, assignment.id),
          eq(educationPlanDigitalCompetencyAssignments.schoolUnitId, input.schoolUnitId),
          eq(educationPlanDigitalCompetencyAssignments.educationPlanId, input.educationPlanId),
          eq(educationPlanDigitalCompetencyAssignments.planRevision, plan.revision),
          eq(educationPlanDigitalCompetencyAssignments.state, 'ACTIVE'),
          eq(educationPlanDigitalCompetencyAssignments.revision, input.expectedRevision),
        ),
      )
      .returning();

    const updated = updatedRows[0];

    if (updated === undefined) {
      return { kind: 'ASSIGNMENT_CHANGED' };
    }

    return {
      kind: 'OK',
      assignment: updated,
    };
  });
}

export async function removeEducationPlanDigitalCompetencyAssignment(
  database: Database,
  input: RemoveEducationPlanDigitalCompetencyAssignmentInput,
): Promise<MutateEducationPlanDigitalCompetencyAssignmentResult> {
  return await database.transaction(async (transaction) => {
    const planRows = await transaction
      .select({
        status: educationPlans.status,
        revision: educationPlans.revision,
      })
      .from(educationPlans)
      .where(
        and(
          eq(educationPlans.id, input.educationPlanId),
          eq(educationPlans.schoolUnitId, input.schoolUnitId),
          eq(educationPlans.ownerMembershipId, input.ownerMembershipId),
        ),
      )
      .limit(1)
      .for('update');

    const plan = planRows[0];

    if (plan === undefined) {
      return { kind: 'PLAN_NOT_FOUND' };
    }

    if (plan.status === 'FINALIZED') {
      return { kind: 'PLAN_FINALIZED' };
    }

    const assignmentRows = await transaction
      .select()
      .from(educationPlanDigitalCompetencyAssignments)
      .where(
        and(
          eq(educationPlanDigitalCompetencyAssignments.id, input.assignmentId),
          eq(educationPlanDigitalCompetencyAssignments.schoolUnitId, input.schoolUnitId),
          eq(educationPlanDigitalCompetencyAssignments.educationPlanId, input.educationPlanId),
        ),
      )
      .limit(1)
      .for('update');

    const assignment = assignmentRows[0];

    if (assignment === undefined || assignment.state !== 'ACTIVE') {
      return { kind: 'ASSIGNMENT_NOT_FOUND' };
    }

    if (assignment.planRevision !== plan.revision) {
      return { kind: 'PLAN_CHANGED' };
    }

    if (assignment.revision !== input.expectedRevision) {
      return { kind: 'ASSIGNMENT_CHANGED' };
    }

    const removedRows = await transaction
      .update(educationPlanDigitalCompetencyAssignments)
      .set({
        state: 'REMOVED',
        updatedByMembershipId: input.actorMembershipId,
        removedByMembershipId: input.actorMembershipId,
        removedAt: input.now,
        revision: sql`${educationPlanDigitalCompetencyAssignments.revision} + 1`,
        updatedAt: input.now,
      })
      .where(
        and(
          eq(educationPlanDigitalCompetencyAssignments.id, assignment.id),
          eq(educationPlanDigitalCompetencyAssignments.schoolUnitId, input.schoolUnitId),
          eq(educationPlanDigitalCompetencyAssignments.educationPlanId, input.educationPlanId),
          eq(educationPlanDigitalCompetencyAssignments.planRevision, plan.revision),
          eq(educationPlanDigitalCompetencyAssignments.state, 'ACTIVE'),
          eq(educationPlanDigitalCompetencyAssignments.revision, input.expectedRevision),
        ),
      )
      .returning();

    const removed = removedRows[0];

    if (removed === undefined) {
      return { kind: 'ASSIGNMENT_CHANGED' };
    }

    return {
      kind: 'OK',
      assignment: removed,
    };
  });
}
