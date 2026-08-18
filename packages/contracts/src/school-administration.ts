export const schoolAdministrationAssignableRoleCodes = [
  'SCHOOL_PRINCIPAL',
  'SCHOOL_VICE_PRINCIPAL',
  'SUBJECT_GROUP_LEADER',
  'TEACHER',
] as const;

export type SchoolAdministrationAssignableRoleCode =
  (typeof schoolAdministrationAssignableRoleCodes)[number];

export type SchoolAdministrationMembershipStatus = 'ACTIVE' | 'SUSPENDED' | 'ENDED';
export type SchoolAdministrationSubjectGroupStatus = 'ACTIVE' | 'ARCHIVED';

export interface SchoolAdministrationSchoolUnit {
  readonly id: string;
  readonly code: string;
  readonly name: string;
}

export interface SchoolAdministrationRole {
  readonly id: string;
  readonly code: string;
  readonly name: string;
}

export interface SchoolAdministrationSubjectGroup {
  readonly id: string;
  readonly name: string;
  readonly status: SchoolAdministrationSubjectGroupStatus;
  readonly revision: number;
}

export interface SchoolAdministrationMember {
  readonly membershipId: string;
  readonly membershipRevision: number;
  readonly userRevision: number;
  readonly userId: string;
  readonly email: string;
  readonly displayName: string;
  readonly membershipStatus: SchoolAdministrationMembershipStatus;
  readonly roles: readonly SchoolAdministrationRole[];
  readonly subjectGroup: SchoolAdministrationSubjectGroup | null;
}

export interface SchoolAdministrationWorkspace {
  readonly schoolUnit: SchoolAdministrationSchoolUnit;
  readonly assignableRoles: readonly SchoolAdministrationRole[];
  readonly subjectGroups: readonly SchoolAdministrationSubjectGroup[];
  readonly members: readonly SchoolAdministrationMember[];
}

export interface CreateSchoolAdministrationMemberRequest {
  readonly email: string;
  readonly displayName: string;
  readonly password: string;
  readonly roleCodes: readonly SchoolAdministrationAssignableRoleCode[];
  readonly subjectGroupId?: string | null;
}

export interface UpdateSchoolAdministrationMemberIdentityRequest {
  readonly email: string;
  readonly displayName: string;
  readonly expectedUserRevision: number;
}

export interface ResetSchoolAdministrationMemberPasswordRequest {
  readonly newPassword: string;
  readonly confirmPassword: string;
}

export interface UpdateSchoolAdministrationMembershipStatusRequest {
  readonly status: SchoolAdministrationMembershipStatus;
  readonly expectedRevision: number;
}

export interface ReplaceSchoolAdministrationMemberRolesRequest {
  readonly roleCodes: readonly SchoolAdministrationAssignableRoleCode[];
}

export interface AssignSchoolAdministrationSubjectGroupRequest {
  readonly subjectGroupId: string | null;
}

export interface CreateSchoolAdministrationSubjectGroupRequest {
  readonly name: string;
}

export interface UpdateSchoolAdministrationSubjectGroupRequest {
  readonly expectedRevision: number;
  readonly name?: string;
  readonly status?: SchoolAdministrationSubjectGroupStatus;
}