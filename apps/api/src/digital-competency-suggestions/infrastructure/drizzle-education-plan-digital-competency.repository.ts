import type { EducationPlanDigitalCompetencySuggestionResult } from '@teaching-plan-ai/contracts';
import {
  readEducationPlanById,
  retrieveThcsDigitalCompetencyCandidates,
} from '@teaching-plan-ai/database';
import { Injectable } from '@nestjs/common';

import type {
  EducationPlanDigitalCompetencyOwnerScope,
  EducationPlanDigitalCompetencyRepository,
  EducationPlanDigitalCompetencyRetrievalInput,
  EducationPlanDigitalCompetencySource,
} from '../application/education-plan-digital-competency.repository-port';
// eslint-disable-next-line @typescript-eslint/consistent-type-imports -- NestJS dependency injection requires the runtime class.
import { DatabaseService } from '../../infrastructure/database/database.service';

@Injectable()
export class DrizzleEducationPlanDigitalCompetencyRepository implements EducationPlanDigitalCompetencyRepository {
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

      candidates: result.candidates.map((candidate) => ({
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
      })),
    };
  }
}
