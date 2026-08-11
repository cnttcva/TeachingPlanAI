import {
  readCurrentContext,
  readEducationPlanById,
  readLatestEducationPlanPedagogicalReview,
} from '@teaching-plan-ai/database';
import { Injectable } from '@nestjs/common';

import type {
  Pl3EducationPlanExportRepository,
  Pl3EducationPlanExportScope,
  Pl3EducationPlanExportSource,
} from '../application/pl3-education-plan-export.repository-port';
// eslint-disable-next-line @typescript-eslint/consistent-type-imports -- NestJS dependency injection requires the runtime class.
import { DatabaseService } from '../../infrastructure/database/database.service';

@Injectable()
export class DrizzlePl3EducationPlanExportRepository implements Pl3EducationPlanExportRepository {
  constructor(private readonly databaseService: DatabaseService) {}

  async readSource(
    scope: Pl3EducationPlanExportScope,
  ): Promise<Pl3EducationPlanExportSource | null> {
    const [plan, currentContext, reviewResult] = await Promise.all([
      readEducationPlanById(this.databaseService.database, {
        id: scope.educationPlanId,
        schoolUnitId: scope.schoolUnitId,
        ownerMembershipId: scope.ownerMembershipId,
      }),
      readCurrentContext(this.databaseService.database, {
        schoolUnitMembershipId: scope.ownerMembershipId,
        userId: scope.userId,
        schoolUnitId: scope.schoolUnitId,
      }),
      readLatestEducationPlanPedagogicalReview(this.databaseService.database, {
        educationPlanId: scope.educationPlanId,
        schoolUnitId: scope.schoolUnitId,
        ownerMembershipId: scope.ownerMembershipId,
      }),
    ]);

    if (plan === null || currentContext === null) {
      return null;
    }

    const review =
      reviewResult.kind === 'OK'
        ? {
            planRevision: reviewResult.value.run.planRevision,
            status: reviewResult.value.run.resultStatus,
            suggestions: reviewResult.value.suggestions.map((suggestion) => ({
              candidate: suggestion.candidate,
              target: suggestion.target,
              integrationSuggestion: suggestion.integrationSuggestion,
              learningActivity: suggestion.learningActivity,
              studentDigitalAction: suggestion.studentDigitalAction,
              productEvidence: suggestion.productEvidence,
              assessmentSuggestion: suggestion.assessmentSuggestion,
              rationale: suggestion.rationale,
              decision: suggestion.decision,
            })),
          }
        : null;

    return {
      schoolName: currentContext.schoolUnit.name,
      teacherName: currentContext.user.displayName,
      plan: {
        academicYear: plan.academicYear,
        subjectName: plan.subjectName,
        gradeLevel: plan.gradeLevel,
        subjectGroupName: plan.subjectGroupName,
        signingPlace: plan.signingPlace,
        signingDate: plan.signingDate,
        status: plan.status,
        revision: plan.revision,
        structuredContent: plan.structuredContent,
      },
      review,
    };
  }
}
