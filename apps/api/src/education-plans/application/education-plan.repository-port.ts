import type {
  EducationPlan,
  EducationPlanConditions,
  EducationPlanDetail,
  EducationPlanStructuredContent,
  EducationPlanStructuredContentSnapshot,
} from '@teaching-plan-ai/contracts';

export interface CreateEducationPlanRecord {
  readonly schoolUnitId: string;
  readonly ownerMembershipId: string;
  readonly title: string;
  readonly academicYear: string;
  readonly subjectName: string;
  readonly gradeLevel: number;
  readonly createdAt: Date;
}

export interface EducationPlanOwnerScope {
  readonly schoolUnitId: string;
  readonly ownerMembershipId: string;
}

export interface ReadEducationPlanRecord extends EducationPlanOwnerScope {
  readonly id: string;
}

export interface UpdateEducationPlanContentRecord extends ReadEducationPlanRecord {
  readonly contentText: string;
  readonly updatedAt: Date;
}

export interface UpdateEducationPlanConditionsRecord extends ReadEducationPlanRecord {
  readonly conditions: EducationPlanConditions;
  readonly updatedAt: Date;
}

export interface UpdateEducationPlanAdministrativeMetadataRecord extends ReadEducationPlanRecord {
  readonly subjectGroupName: string | null;
  readonly signingPlace: string | null;
  readonly signingDate: string | null;
  readonly updatedAt: Date;
}
export interface UpdateEducationPlanStructuredContentRecord extends ReadEducationPlanRecord {
  readonly structuredContent: EducationPlanStructuredContent;
  readonly updatedAt: Date;
}

export interface UpdateEducationPlanDocumentImportRecord extends ReadEducationPlanRecord {
  readonly contentText: string;
  readonly structuredContent: EducationPlanStructuredContent | null;
  readonly updatedAt: Date;
}

export interface UpdateEducationPlanSummaryRecord extends ReadEducationPlanRecord {
  readonly title: string;
  readonly academicYear: string;
  readonly subjectName: string;
  readonly gradeLevel: number;
  readonly updatedAt: Date;
}

export type DeleteEducationPlanRecord = ReadEducationPlanRecord;

export interface EducationPlanRepository {
  create(input: CreateEducationPlanRecord): Promise<EducationPlan>;

  listByOwner(scope: EducationPlanOwnerScope): Promise<readonly EducationPlan[]>;

  readById(input: ReadEducationPlanRecord): Promise<EducationPlanDetail | null>;

  updateContent(input: UpdateEducationPlanContentRecord): Promise<EducationPlanDetail | null>;

  updateConditions(input: UpdateEducationPlanConditionsRecord): Promise<EducationPlanDetail | null>;

  updateAdministrativeMetadata?(
    input: UpdateEducationPlanAdministrativeMetadataRecord,
  ): Promise<EducationPlanDetail | null>;
  readStructuredContent(
    input: ReadEducationPlanRecord,
  ): Promise<EducationPlanStructuredContentSnapshot | null>;

  updateStructuredContent(
    input: UpdateEducationPlanStructuredContentRecord,
  ): Promise<EducationPlanStructuredContentSnapshot | null>;

  updateImportedDocument(
    input: UpdateEducationPlanDocumentImportRecord,
  ): Promise<EducationPlanDetail | null>;

  updateSummary(input: UpdateEducationPlanSummaryRecord): Promise<EducationPlan | null>;

  deleteDraft(input: DeleteEducationPlanRecord): Promise<boolean>;
}
