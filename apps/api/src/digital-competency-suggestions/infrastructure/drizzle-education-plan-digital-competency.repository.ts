import type {
  EducationPlanDigitalCompetencyComponentCandidate,
  EducationPlanDigitalCompetencySuggestionResult,
} from '@teaching-plan-ai/contracts';
import {
  readEducationPlanById,
  retrieveThcsDigitalCompetencyCandidates,
  retrieveThcsDigitalCompetencyCandidatesBatch,
  type ThcsDigitalCompetencyComponentCandidate as DatabaseDigitalCompetencyComponentCandidate,
} from '@teaching-plan-ai/database';
import { Injectable } from '@nestjs/common';

import type {
  EducationPlanDigitalCompetencyLessonOpportunityRepository,
  EducationPlanDigitalCompetencyLessonOpportunitySource,
  EducationPlanDigitalCompetencyRequirementRetrievalResult,
} from '../application/education-plan-digital-competency-lesson-opportunity.repository-port';
import type {
  EducationPlanDigitalCompetencyOwnerScope,
  EducationPlanDigitalCompetencyRepository,
  EducationPlanDigitalCompetencyRetrievalInput,
  EducationPlanDigitalCompetencySource,
} from '../application/education-plan-digital-competency.repository-port';
// eslint-disable-next-line @typescript-eslint/consistent-type-imports -- NestJS dependency injection requires the runtime class.
import { DatabaseService } from '../../infrastructure/database/database.service';

function toContractCandidate(
  candidate: DatabaseDigitalCompetencyComponentCandidate,
): EducationPlanDigitalCompetencyComponentCandidate {
  return {
    domainCode: candidate.domainCode,
    domainName: candidate.domainName,
    componentCode: candidate.componentCode,
    componentName: candidate.componentName,
    score: candidate.score,
    matchedKeywords: candidate.matchedKeywords,
    subjectPriorityMatched: candidate.subjectPriorityMatched,
    matchedRequiredConditions: candidate.matchedRequiredConditions,
    requiredConditions: candidate.requiredConditions,
    exclusionCases: candidate.exclusionCases,
    suggestedEvidence: candidate.suggestedEvidence,
    representativeExample: candidate.representativeExample,
    sourceReference: candidate.sourceReference,
    indicators: candidate.indicators.map((indicator) => ({
      code: indicator.code,
      description: indicator.description,
      gradeBand: indicator.gradeBand,
      proficiencyLevel: indicator.proficiencyLevel,
      sourceReference: indicator.sourceReference,
    })),
  };
}

@Injectable()
export class DrizzleEducationPlanDigitalCompetencyRepository
  implements
    EducationPlanDigitalCompetencyRepository,
    EducationPlanDigitalCompetencyLessonOpportunityRepository
{
  constructor(private readonly databaseService: DatabaseService) {}

  async readOwnedPlan(
    scope: EducationPlanDigitalCompetencyOwnerScope,
  ): Promise<EducationPlanDigitalCompetencySource | null> {
    const plan = await readEducationPlanById(this.databaseService.database, scope);

    if (plan === null) {
      return null;
    }

    return {
      subjectName: plan.subjectName,
      gradeLevel: plan.gradeLevel,
      contentText: plan.contentText,
      conditions: plan.conditions,
    };
  }

  async retrieveCandidates(
    input: EducationPlanDigitalCompetencyRetrievalInput,
  ): Promise<EducationPlanDigitalCompetencySuggestionResult> {
    const result = await retrieveThcsDigitalCompetencyCandidates(
      this.databaseService.database,
      input,
    );

    return {
      status: result.status,
      frameworkVersion: result.frameworkVersion,
      gradeBand: result.gradeBand,
      proficiencyLevel: result.proficiencyLevel,
      mappingRules: result.mappingRules,
      candidates: result.candidates.map(toContractCandidate),
    };
  }

  async readOwnedPlanForLessonOpportunities(
    scope: EducationPlanDigitalCompetencyOwnerScope,
  ): Promise<EducationPlanDigitalCompetencyLessonOpportunitySource | null> {
    const plan = await readEducationPlanById(this.databaseService.database, scope);

    if (plan === null) {
      return null;
    }

    return {
      planRevision: plan.revision,
      subjectName: plan.subjectName,
      gradeLevel: plan.gradeLevel,
      conditions: plan.conditions,
      distribution:
        plan.structuredContent?.schemaVersion === 'PL3/v1'
          ? plan.structuredContent.distribution.map((row) => ({
              lessonName: row.lessonName,
            }))
          : null,
    };
  }

  async retrieveRequirementCandidates(
    input: Parameters<
      EducationPlanDigitalCompetencyLessonOpportunityRepository['retrieveRequirementCandidates']
    >[0],
  ): Promise<EducationPlanDigitalCompetencyRequirementRetrievalResult> {
    const result = await retrieveThcsDigitalCompetencyCandidatesBatch(
      this.databaseService.database,
      {
        subjectName: input.subjectName,
        gradeLevel: input.gradeLevel,
        conditions: input.conditions,
        contexts: input.requirements.map((requirement) => ({
          contextId: requirement.requirementRef,
          contentText: requirement.requirementText,
        })),
      },
    );

    return {
      frameworkVersion: result.frameworkVersion,
      gradeBand: result.gradeBand,
      proficiencyLevel: result.proficiencyLevel,
      mappingRules: result.mappingRules,
      requirements: result.contexts.map((context) => ({
        requirementRef: context.contextId,
        candidates: context.candidates.map((candidate) => ({
          digitalCompetencyComponentId: candidate.digitalCompetencyComponentId,
          candidate: toContractCandidate(candidate),
        })),
      })),
    };
  }
}
