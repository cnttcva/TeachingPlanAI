import {
  readCurrentContext,
  readSubjectGroupPlanDetail,
  readSubjectGroupPlanWorkspaceContext,
} from '@teaching-plan-ai/database';
import { Injectable } from '@nestjs/common';

import type {
  Pl1SubjectGroupPlanExportRepository,
  Pl1SubjectGroupPlanExportScope,
  Pl1SubjectGroupPlanExportSource,
} from '../application/pl1-subject-group-plan-export.repository-port';
// eslint-disable-next-line @typescript-eslint/consistent-type-imports -- NestJS dependency injection requires the runtime class.
import { DatabaseService } from '../../infrastructure/database/database.service';

@Injectable()
export class DrizzlePl1SubjectGroupPlanExportRepository
  implements Pl1SubjectGroupPlanExportRepository
{
  constructor(private readonly databaseService: DatabaseService) {}

  async readSource(
    scope: Pl1SubjectGroupPlanExportScope,
  ): Promise<Pl1SubjectGroupPlanExportSource | null> {
    const detail = await readSubjectGroupPlanDetail(
      this.databaseService.database,
      {
        schoolUnitId: scope.schoolUnitId,
        actorMembershipId: scope.actorMembershipId,
        subjectGroupPlanId: scope.subjectGroupPlanId,
      },
    );

    if (detail === null) {
      return null;
    }

    const [workspace, currentContext] = await Promise.all([
      readSubjectGroupPlanWorkspaceContext(
        this.databaseService.database,
        {
          schoolUnitId: scope.schoolUnitId,
          actorMembershipId: scope.actorMembershipId,
          academicYear: detail.plan.academicYear,
        },
      ),
      readCurrentContext(this.databaseService.database, {
        schoolUnitMembershipId: scope.actorMembershipId,
        userId: scope.userId,
        schoolUnitId: scope.schoolUnitId,
      }),
    ]);

    const workspacePlan = workspace?.plan ?? null;

    if (
      workspace === null ||
      currentContext === null ||
      workspacePlan === null ||
      workspace.subjectGroup.id !== detail.plan.subjectGroupId ||
      workspacePlan.id !== detail.plan.id ||
      workspacePlan.schoolUnitId !== scope.schoolUnitId ||
      workspacePlan.subjectGroupId !== detail.plan.subjectGroupId ||
      workspacePlan.academicYear !== detail.plan.academicYear ||
      workspacePlan.status !== detail.plan.status ||
      workspacePlan.revision !== detail.plan.revision ||
      (workspacePlan.finalizedAt?.getTime() ?? null) !==
        (detail.plan.finalizedAt?.getTime() ?? null)
    ) {
      return null;
    }

    return {
      schoolName: currentContext.schoolUnit.name,
      subjectGroupName: workspace.subjectGroup.name,
      actorRoleCodes: currentContext.roles.map((role) => role.code),
      plan: {
        academicYear: workspacePlan.academicYear,
        status: workspacePlan.status,
        revision: workspacePlan.revision,
        finalizedAt: workspacePlan.finalizedAt?.toISOString() ?? null,
        structuredContent: workspacePlan.structuredContent,
      },
    };
  }
}
