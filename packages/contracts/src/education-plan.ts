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
