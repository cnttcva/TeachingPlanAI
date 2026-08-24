import type {
  CreateEducationPlanDigitalCompetencyAssignmentRequest,
  EducationPlanDigitalCompetencyAssignment,
  EducationPlanDigitalCompetencyAssignmentList,
  EducationPlanDigitalCompetencyAssignmentOptionList,
  RemoveEducationPlanDigitalCompetencyAssignmentRequest,
  UpdateEducationPlanDigitalCompetencyAssignmentRequest,
} from '@teaching-plan-ai/contracts';

export interface EducationPlanDigitalCompetencyAssignmentOwnerScope {
  readonly educationPlanId: string;
  readonly schoolUnitId: string;
  readonly ownerMembershipId: string;
}

export type EducationPlanDigitalCompetencyAssignmentOptionsResult =
  | {
      readonly kind: 'OK';
      readonly value: EducationPlanDigitalCompetencyAssignmentOptionList;
    }
  | {
      readonly kind: 'PLAN_NOT_FOUND' | 'PLAN_FINALIZED' | 'UNSUPPORTED_GRADE';
    };

export type EducationPlanDigitalCompetencyAssignmentCreateResult =
  | {
      readonly kind: 'OK';
      readonly value: EducationPlanDigitalCompetencyAssignment;
    }
  | {
      readonly kind:
        | 'PLAN_NOT_FOUND'
        | 'PLAN_FINALIZED'
        | 'PLAN_CHANGED'
        | 'TARGET_INVALID'
        | 'COMPONENT_INVALID'
        | 'CONFLICT';
    };

export type EducationPlanDigitalCompetencyAssignmentMutationResult =
  | {
      readonly kind: 'OK';
      readonly value: EducationPlanDigitalCompetencyAssignment;
    }
  | {
      readonly kind:
        | 'PLAN_NOT_FOUND'
        | 'PLAN_FINALIZED'
        | 'PLAN_CHANGED'
        | 'ASSIGNMENT_NOT_FOUND'
        | 'ASSIGNMENT_CHANGED';
    };

export interface EducationPlanDigitalCompetencyAssignmentRepository {
  listActiveOwnedAssignments(
    scope: EducationPlanDigitalCompetencyAssignmentOwnerScope,
  ): Promise<EducationPlanDigitalCompetencyAssignmentList | null>;

  listManualOptions(
    scope: EducationPlanDigitalCompetencyAssignmentOwnerScope,
  ): Promise<EducationPlanDigitalCompetencyAssignmentOptionsResult>;

  createManualAssignment(
    scope: EducationPlanDigitalCompetencyAssignmentOwnerScope,
    request: CreateEducationPlanDigitalCompetencyAssignmentRequest,
    now: Date,
  ): Promise<EducationPlanDigitalCompetencyAssignmentCreateResult>;

  updateAssignment(
    scope: EducationPlanDigitalCompetencyAssignmentOwnerScope,
    assignmentId: string,
    request: UpdateEducationPlanDigitalCompetencyAssignmentRequest,
    now: Date,
  ): Promise<EducationPlanDigitalCompetencyAssignmentMutationResult>;

  removeAssignment(
    scope: EducationPlanDigitalCompetencyAssignmentOwnerScope,
    assignmentId: string,
    request: RemoveEducationPlanDigitalCompetencyAssignmentRequest,
    now: Date,
  ): Promise<EducationPlanDigitalCompetencyAssignmentMutationResult>;
}
