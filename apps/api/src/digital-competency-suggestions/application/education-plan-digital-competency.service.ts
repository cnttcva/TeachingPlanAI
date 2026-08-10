import type { EducationPlanDigitalCompetencySuggestionResult } from '@teaching-plan-ai/contracts';

import type { AuthenticatedPrincipal } from '../../authentication/application/authenticated-principal';
import type { EducationPlanDigitalCompetencyRepository } from './education-plan-digital-competency.repository-port';

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export class EducationPlanDigitalCompetencyNotFoundError extends Error {
  constructor() {
    super('Education Plan was not found.');

    this.name = 'EducationPlanDigitalCompetencyNotFoundError';
  }
}

export class EducationPlanDigitalCompetencyInputIncompleteError extends Error {
  constructor() {
    super(
      'Education Plan content and real-world conditions are required before Digital Competency retrieval.',
    );

    this.name = 'EducationPlanDigitalCompetencyInputIncompleteError';
  }
}

export class EducationPlanDigitalCompetencyUnsupportedGradeError extends Error {
  constructor() {
    super('Digital Competency suggestions currently support THCS grades 6 through 9.');

    this.name = 'EducationPlanDigitalCompetencyUnsupportedGradeError';
  }
}

function validatePlanId(id: string): string {
  if (!uuidPattern.test(id)) {
    throw new EducationPlanDigitalCompetencyNotFoundError();
  }

  return id;
}

export class EducationPlanDigitalCompetencyService {
  constructor(private readonly repository: EducationPlanDigitalCompetencyRepository) {}

  async getCandidates(
    principal: AuthenticatedPrincipal,
    id: string,
  ): Promise<EducationPlanDigitalCompetencySuggestionResult> {
    const plan = await this.repository.readOwnedPlan({
      id: validatePlanId(id),

      schoolUnitId: principal.schoolUnitId,

      ownerMembershipId: principal.schoolUnitMembershipId,
    });

    if (plan === null) {
      throw new EducationPlanDigitalCompetencyNotFoundError();
    }

    if (plan.gradeLevel < 6 || plan.gradeLevel > 9) {
      throw new EducationPlanDigitalCompetencyUnsupportedGradeError();
    }

    if (
      plan.contentText === null ||
      plan.contentText.trim().length === 0 ||
      plan.conditions === null
    ) {
      throw new EducationPlanDigitalCompetencyInputIncompleteError();
    }

    return await this.repository.retrieveCandidates({
      subjectName: plan.subjectName,

      gradeLevel: plan.gradeLevel,

      contentText: plan.contentText,

      conditions: plan.conditions,
    });
  }
}
