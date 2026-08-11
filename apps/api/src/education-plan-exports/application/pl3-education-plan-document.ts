export interface Pl3EducationPlanDistributionItem {
  readonly lessonName: string;
  readonly periods: number;
  readonly timing: string;
  readonly teachingEquipment: string;
  readonly teachingLocation: string;
}

export interface Pl3EducationPlanElectiveTopicItem {
  readonly topicName: string;
  readonly periods: number;
  readonly timing: string;
  readonly teachingEquipment: string;
  readonly teachingLocation: string;
}

export interface Pl3EducationPlanApprovedDigitalIntegration {
  readonly distributionIndex: number;
  readonly lessonName: string;

  readonly componentCode: string;
  readonly componentName: string;
  readonly indicatorCodes: readonly string[];

  readonly integrationSuggestion: string;
  readonly learningActivity: string;
  readonly studentDigitalAction: string;
  readonly productEvidence: string;
  readonly assessmentSuggestion: string;
  readonly rationale: string;
}

export interface Pl3EducationPlanDocument {
  readonly schoolName: string;
  readonly subjectGroupName: string;
  readonly teacherName: string;

  readonly subjectName: string;
  readonly className: string;
  readonly academicYear: string;

  readonly distribution: readonly Pl3EducationPlanDistributionItem[];
  readonly electiveTopics: readonly Pl3EducationPlanElectiveTopicItem[];

  readonly otherDuties: readonly string[];

  /**
   * Teacher-approved digital competency integrations are supplementary
   * export information. They must never alter the six official PL III
   * distribution columns.
   */
  readonly approvedDigitalIntegrations: readonly Pl3EducationPlanApprovedDigitalIntegration[];

  readonly signingPlace: string;
  readonly signingDateText: string;
}
