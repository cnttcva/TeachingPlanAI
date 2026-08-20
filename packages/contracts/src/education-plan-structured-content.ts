import type { EducationPlanStatus } from './education-plan.js';

export interface EducationPlanPl3DistributionItem {
  readonly lessonName: string;
  readonly periods: number;
  readonly timing: string;
  readonly teachingEquipment: string;
  readonly teachingLocation: string;
}

export interface EducationPlanPl3ElectiveTopicItem {
  readonly topicName: string;
  readonly periods: number;
  readonly timing: string;
  readonly teachingEquipment: string;
  readonly teachingLocation: string;
}

export interface EducationPlanPl3StructuredContent {
  readonly schemaVersion: 'PL3/v1';
  readonly distribution: readonly EducationPlanPl3DistributionItem[];
  readonly electiveTopics: readonly EducationPlanPl3ElectiveTopicItem[];
  readonly otherDuties: readonly string[];
}

export type EducationPlanStructuredContent = EducationPlanPl3StructuredContent;

export interface EducationPlanStructuredContentSnapshot {
  readonly educationPlanId: string;
  readonly planRevision: number;
  readonly planStatus: EducationPlanStatus;
  readonly structuredContent: EducationPlanStructuredContent | null;
}

export type UpdateEducationPlanStructuredContentRequest = EducationPlanPl3StructuredContent;

export interface EducationPlanDocxImportPreview {
  readonly fileName: string;
  readonly fileSize: number;
  readonly previewFingerprint: string;
  readonly structuredContent: EducationPlanStructuredContent;
  readonly distributionCount: number;
  readonly totalPeriods: number;
  readonly electiveTopicCount: number;
  readonly otherDutyCount: number;
}
