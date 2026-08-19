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

export interface Pl3EducationPlanApprovedAiEducationIntegration {
  readonly distributionIndex: number;
  readonly lessonName: string;

  readonly componentCode: 'NLa' | 'NLb' | 'NLc' | 'NLd';
  readonly componentName: string;
  readonly requirementCode: string;
  readonly requirementText: string;

  readonly integrationSuggestion: string;
  readonly learningActivity: string;
  readonly studentAction: string;
  readonly productEvidence: string;
  readonly assessmentSuggestion: string;
  readonly rationale: string;
  readonly safetyEthicsNote: string;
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

  /** Teacher-approved AI Education integrations are optional supplementary export information. */
  readonly approvedAiEducationIntegrations: readonly Pl3EducationPlanApprovedAiEducationIntegration[];

  readonly signingPlace: string;
  readonly signingDateText: string;
}
