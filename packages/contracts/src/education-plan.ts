export const educationPlanStatuses = ['DRAFT', 'FINALIZED'] as const;

export type EducationPlanStatus = (typeof educationPlanStatuses)[number];

export const educationPlanSupportedSubjectNames = [
  'Công nghệ',
  'Giáo dục công dân',
  'Giáo dục thể chất',
  'Hoạt động trải nghiệm, hướng nghiệp',
  'Khoa học tự nhiên',
  'Lịch sử và Địa lí',
  'Nghệ thuật',
  'Ngữ văn',
  'Nội dung giáo dục của địa phương',
  'Tiếng Anh',
  'Tin học',
  'Toán',
] as const;

export type EducationPlanSupportedSubjectName =
  (typeof educationPlanSupportedSubjectNames)[number];

export const educationPlanInternetAccessLevels = ['NONE', 'LIMITED', 'STABLE'] as const;

export type EducationPlanInternetAccess = (typeof educationPlanInternetAccessLevels)[number];

export const educationPlanStudentDeviceAccessLevels = [
  'NONE',
  'SHARED',
  'MOST_STUDENTS',
  'ONE_TO_ONE',
] as const;

export type EducationPlanStudentDeviceAccess =
  (typeof educationPlanStudentDeviceAccessLevels)[number];

export const educationPlanStudentDigitalReadinessLevels = [
  'LOW',
  'MIXED',
  'ADEQUATE',
  'HIGH',
] as const;

export type EducationPlanStudentDigitalReadiness =
  (typeof educationPlanStudentDigitalReadinessLevels)[number];

export interface EducationPlanConditions {
  readonly internetAccess: EducationPlanInternetAccess;
  readonly studentDeviceAccess: EducationPlanStudentDeviceAccess;
  readonly teacherDeviceAvailable: boolean;
  readonly classroomDisplayAvailable: boolean;
  readonly computerLabAvailable: boolean;
  readonly studentDigitalReadiness: EducationPlanStudentDigitalReadiness;
  readonly classSize: number | null;
  readonly additionalNotes: string;
}

export interface CreateEducationPlanRequest {
  readonly title: string;
  readonly academicYear: string;
  readonly subjectName: string;
  readonly gradeLevel: number;
}

export type UpdateEducationPlanSummaryRequest = CreateEducationPlanRequest;

export interface EducationPlan {
  readonly id: string;
  readonly title: string;
  readonly academicYear: string;
  readonly subjectName: string;
  readonly gradeLevel: number;
  readonly status: EducationPlanStatus;
  readonly previousPlanId: string | null;
  readonly planVersion: number;
  readonly revision: number;
  readonly createdAt: string;
  readonly updatedAt: string;
  readonly finalizedAt: string | null;
}

export interface EducationPlanDetail extends EducationPlan {
  readonly contentText: string | null;
  readonly conditions: EducationPlanConditions | null;
  readonly subjectGroupName?: string | null;
  readonly signingPlace?: string | null;
  readonly signingDate?: string | null;
}

export interface UpdateEducationPlanContentRequest {
  readonly contentText: string;
}

export type UpdateEducationPlanConditionsRequest = EducationPlanConditions;
export interface UpdateEducationPlanAdministrativeMetadataRequest {
  readonly subjectGroupName: string | null;
  readonly signingPlace: string | null;
  readonly signingDate: string | null;
}

export const educationPlanRevisionRequestStatuses = [
  'PENDING',
  'APPROVED',
  'REJECTED',
] as const;

export type EducationPlanRevisionRequestStatus =
  (typeof educationPlanRevisionRequestStatuses)[number];

export interface EducationPlanRevisionRequest {
  readonly id: string;
  readonly sourceEducationPlanId: string;
  readonly sourcePlanRevision: number;
  readonly sourceFinalizedAt: string;
  readonly subjectGroupId: string;
  readonly requesterMembershipId: string;
  readonly reason: string;
  readonly status: EducationPlanRevisionRequestStatus;
  readonly reviewerMembershipId: string | null;
  readonly decisionNote: string | null;
  readonly decidedAt: string | null;
  readonly replacementEducationPlanId: string | null;
  readonly revision: number;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface CreateEducationPlanRevisionRequestRequest {
  readonly reason: string;
}

export interface ApproveEducationPlanRevisionRequestRequest {
  readonly action: 'APPROVE';
  readonly decisionNote?: string;
}

export interface RejectEducationPlanRevisionRequestRequest {
  readonly action: 'REJECT';
  readonly decisionNote: string;
}

export type DecideEducationPlanRevisionRequestRequest =
  | ApproveEducationPlanRevisionRequestRequest
  | RejectEducationPlanRevisionRequestRequest;

export interface EducationPlanRevisionPendingItem {
  readonly request: EducationPlanRevisionRequest;
  readonly sourcePlan: {
    readonly id: string;
    readonly title: string;
    readonly academicYear: string;
    readonly subjectName: string;
    readonly gradeLevel: number;
    readonly planVersion: number;
    readonly finalizedAt: string;
  };
  readonly requester: {
    readonly membershipId: string;
    readonly displayName: string;
  };
  readonly subjectGroup: {
    readonly id: string;
    readonly name: string;
  };
}

export interface EducationPlanRevisionDecisionResult {
  readonly request: EducationPlanRevisionRequest;
  readonly replacementPlan: EducationPlan | null;
}
