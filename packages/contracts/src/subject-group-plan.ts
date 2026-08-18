export const subjectGroupStatuses = ['ACTIVE', 'ARCHIVED'] as const;

export type SubjectGroupStatus = (typeof subjectGroupStatuses)[number];

export const subjectGroupMembershipStatuses = ['ACTIVE', 'ENDED'] as const;

export type SubjectGroupMembershipStatus = (typeof subjectGroupMembershipStatuses)[number];

export const subjectGroupPlanStatuses = ['DRAFT', 'FINALIZED'] as const;

export type SubjectGroupPlanStatus = (typeof subjectGroupPlanStatuses)[number];

export interface SubjectGroupPl1ProfessionalStandardSummary {
  readonly good: number | null;
  readonly fair: number | null;
  readonly satisfactory: number | null;
  readonly unsatisfactory: number | null;
}

export interface SubjectGroupPl1TeachingStaffSummary {
  readonly teacherCount: number | null;
  readonly collegeCount: number | null;
  readonly universityCount: number | null;
  readonly postgraduateCount: number | null;
  readonly professionalStandard: SubjectGroupPl1ProfessionalStandardSummary;
}

export interface SubjectGroupPl1EquipmentItem {
  readonly name: string;
  readonly quantity: number | null;
  readonly experimentPracticeLessons: string;
  readonly notes: string;
}

export interface SubjectGroupPl1FacilityItem {
  readonly name: string;
  readonly quantity: number | null;
  readonly usageScope: string;
  readonly notes: string;
}

export interface SubjectGroupPl1Situation {
  readonly classCount: number | null;
  readonly studentCount: number | null;
  readonly electiveStudentCount: number | null;
  readonly teachingStaff: SubjectGroupPl1TeachingStaffSummary;
  readonly equipment: readonly SubjectGroupPl1EquipmentItem[];
  readonly facilities: readonly SubjectGroupPl1FacilityItem[];
}

export interface SubjectGroupPl1DistributionItem {
  readonly lessonName: string;
  readonly periods: number;
  readonly requirements: readonly string[];
}

export interface SubjectGroupPl1ElectiveTopicItem {
  readonly topicName: string;
  readonly periods: number;
  readonly requirements: readonly string[];
}

export const subjectGroupPl1PeriodicAssessmentTypes = [
  'MIDTERM_1',
  'FINAL_1',
  'MIDTERM_2',
  'FINAL_2',
] as const;

export type SubjectGroupPl1PeriodicAssessmentType =
  (typeof subjectGroupPl1PeriodicAssessmentTypes)[number];

export interface SubjectGroupPl1PeriodicAssessmentItem {
  readonly type: SubjectGroupPl1PeriodicAssessmentType;
  readonly duration: string;
  readonly timing: string;
  readonly requirements: readonly string[];
  readonly format: string;
}

export interface SubjectGroupPl1Document {
  readonly subjectName: string;
  readonly gradeLevel: number;
  readonly situation: SubjectGroupPl1Situation;
  readonly distribution: readonly SubjectGroupPl1DistributionItem[];
  readonly electiveTopics: readonly SubjectGroupPl1ElectiveTopicItem[];
  readonly periodicAssessments: readonly SubjectGroupPl1PeriodicAssessmentItem[];
  readonly otherContents: readonly string[];
}

export interface SubjectGroupPlanPl1StructuredContent {
  readonly schemaVersion: 'PL1/v1';
  readonly documents: readonly SubjectGroupPl1Document[];
}

export type SubjectGroupPlanStructuredContent = SubjectGroupPlanPl1StructuredContent;

export interface SubjectGroupPlanStructuredContentSnapshot {
  readonly subjectGroupPlanId: string;
  readonly planRevision: number;
  readonly planStatus: SubjectGroupPlanStatus;
  readonly structuredContent: SubjectGroupPlanStructuredContent | null;
}

export interface SubjectGroupPlanPl1RequirementSuggestionSource {
  readonly title: string;
  readonly legalBasis: string;
  readonly sourceFile: string;
  readonly pageFrom: number;
  readonly pageTo: number;
}

export type SubjectGroupPlanPl1DistributionRequirementSuggestion =
  | {
      readonly distributionIndex: number;
      readonly lessonName: string;
      readonly status: 'MATCHED';
      readonly knowledgeCardId: string;
      readonly matchedBy: 'CONTENT_NAME' | 'ALIAS';
      readonly matchedText: string;
      readonly topicCode: string;
      readonly topicName: string;
      readonly contentName: string;
      readonly suggestedRequirements: readonly string[];
      readonly source: SubjectGroupPlanPl1RequirementSuggestionSource;
    }
  | {
      readonly distributionIndex: number;
      readonly lessonName: string;
      readonly status: 'NO_MATCH';
    };

export interface SubjectGroupPlanPl1DocumentRequirementSuggestions {
  readonly documentIndex: number;
  readonly subjectName: string;
  readonly gradeLevel: number;
  readonly distribution: readonly SubjectGroupPlanPl1DistributionRequirementSuggestion[];
}

export interface SubjectGroupPlanPl1RequirementSuggestionsSnapshot {
  readonly subjectGroupPlanId: string;
  readonly planRevision: number;
  readonly planStatus: SubjectGroupPlanStatus;
  readonly documents: readonly SubjectGroupPlanPl1DocumentRequirementSuggestions[];
  readonly taxonomyDocuments: readonly SubjectGroupPlanPl1RequirementTaxonomyDocument[];
}

export interface SubjectGroupPlanPl1RequirementTaxonomyContent {
  readonly knowledgeCardId: string;
  readonly contentName: string;
  readonly suggestedRequirements: readonly string[];
  readonly source: SubjectGroupPlanPl1RequirementSuggestionSource;
}

export interface SubjectGroupPlanPl1RequirementTaxonomyTopic {
  readonly topicCode: string;
  readonly topicName: string;
  readonly contents: readonly SubjectGroupPlanPl1RequirementTaxonomyContent[];
}

export interface SubjectGroupPlanPl1RequirementTaxonomyDocument {
  readonly documentIndex: number;
  readonly subjectName: string;
  readonly gradeLevel: number;
  readonly topics: readonly SubjectGroupPlanPl1RequirementTaxonomyTopic[];
}

export interface SubjectGroupPlanPl1RequirementTaxonomySnapshot {
  readonly subjectGroupPlanId: string;
  readonly planRevision: number;
  readonly planStatus: SubjectGroupPlanStatus;
  readonly documents: readonly SubjectGroupPlanPl1RequirementTaxonomyDocument[];
}

export type UpdateSubjectGroupPlanStructuredContentRequest = SubjectGroupPlanPl1StructuredContent;

export interface SubjectGroup {
  readonly id: string;
  readonly name: string;
  readonly status: SubjectGroupStatus;
  readonly revision: number;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface SubjectGroupMembership {
  readonly subjectGroupId: string;
  readonly schoolUnitMembershipId: string;
  readonly status: SubjectGroupMembershipStatus;
  readonly joinedAt: string;
  readonly endedAt: string | null;
}

export interface SubjectGroupPlan {
  readonly id: string;
  readonly subjectGroupId: string;
  readonly academicYear: string;
  readonly status: SubjectGroupPlanStatus;
  readonly revision: number;
  readonly createdAt: string;
  readonly updatedAt: string;
  readonly finalizedAt: string | null;
}

export interface SubjectGroupPlanSource {
  readonly educationPlanId: string;
  readonly sourceRevision: number;
  readonly sourceFinalizedAt: string;
}

export interface SubjectGroupPlanDetail extends SubjectGroupPlan {
  readonly sources: readonly SubjectGroupPlanSource[];
}

export interface SubjectGroupPlanWorkspaceContext {
  readonly subjectGroup: SubjectGroup;
  readonly academicYear: string;
  readonly plan: SubjectGroupPlan | null;
}

export interface CreateSubjectGroupPlanRequest {
  readonly subjectGroupId: string;
  readonly academicYear: string;
}

export interface AddSubjectGroupPlanSourceRequest {
  readonly educationPlanId: string;
}

export interface ResolveSubjectGroupPlanConflictRequest {
  readonly subjectName: string;
  readonly gradeLevel: number;
  readonly selectedEducationPlanId: string;
}

export interface SubjectGroupPlanConflictResolution {
  readonly subjectGroupPlanId: string;
  readonly subjectName: string;
  readonly gradeLevel: number;
  readonly selectedEducationPlanId: string;
  readonly selectedSourceRevision: number;
  readonly selectedSourceFinalizedAt: string;
  readonly resolvedAt: string;
  readonly revision: number;
}

export interface SubjectGroupPl3SourceCandidate {
  readonly educationPlanId: string;
  readonly title: string;
  readonly academicYear: string;
  readonly subjectName: string;
  readonly gradeLevel: number;
  readonly teacherName: string;
  readonly sourceRevision: number;
  readonly sourceFinalizedAt: string;
}
