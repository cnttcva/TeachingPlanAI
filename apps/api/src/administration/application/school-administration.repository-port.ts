import type {
  SchoolAdministrationAssignableRoleCode,
  SchoolAdministrationMember,
  SchoolAdministrationMembershipStatus,
  SchoolAdministrationRole,
  SchoolAdministrationSubjectGroup,
  SchoolAdministrationSubjectGroupStatus,
} from '@teaching-plan-ai/contracts';

export interface SchoolAdministrationRepositorySnapshot {
  readonly assignableRoles: readonly SchoolAdministrationRole[];
  readonly subjectGroups: readonly SchoolAdministrationSubjectGroup[];
  readonly members: readonly SchoolAdministrationMember[];
}

export interface CreateSchoolAdministrationMemberInput {
  readonly schoolUnitId: string;
  readonly email: string;
  readonly displayName: string;
  readonly passwordHash: string;
  readonly roleCodes: readonly SchoolAdministrationAssignableRoleCode[];
  readonly subjectGroupId: string | null;
}

export type CreateSchoolAdministrationMemberResult =
  | { readonly kind: 'CREATED' }
  | { readonly kind: 'EMAIL_EXISTS' }
  | { readonly kind: 'ROLE_CATALOG_INVALID' }
  | { readonly kind: 'SUBJECT_GROUP_NOT_FOUND' };

export type SchoolAdministrationMutationResult =
  | { readonly kind: 'UPDATED' }
  | { readonly kind: 'NOT_FOUND' }
  | { readonly kind: 'STALE' }
  | { readonly kind: 'CONFLICT' }
  | { readonly kind: 'IDENTITY_SHARED' }
  | { readonly kind: 'ROLE_CATALOG_INVALID' }
  | { readonly kind: 'SUBJECT_GROUP_NOT_FOUND' };

export interface SchoolAdministrationRepository {
  readWorkspace(schoolUnitId: string): Promise<SchoolAdministrationRepositorySnapshot>;

  createMember(
    input: CreateSchoolAdministrationMemberInput,
  ): Promise<CreateSchoolAdministrationMemberResult>;

  updateMemberIdentity(input: {
    readonly schoolUnitId: string;
    readonly membershipId: string;
    readonly email: string;
    readonly displayName: string;
    readonly expectedUserRevision: number;
  }): Promise<SchoolAdministrationMutationResult>;

  resetMemberPassword(input: {
    readonly schoolUnitId: string;
    readonly membershipId: string;
    readonly passwordHash: string;
  }): Promise<SchoolAdministrationMutationResult>;

  updateMembershipStatus(input: {
    readonly schoolUnitId: string;
    readonly membershipId: string;
    readonly status: SchoolAdministrationMembershipStatus;
    readonly expectedRevision: number;
  }): Promise<SchoolAdministrationMutationResult>;

  replaceMemberRoles(input: {
    readonly schoolUnitId: string;
    readonly membershipId: string;
    readonly roleCodes: readonly SchoolAdministrationAssignableRoleCode[];
  }): Promise<SchoolAdministrationMutationResult>;

  assignMemberSubjectGroup(input: {
    readonly schoolUnitId: string;
    readonly membershipId: string;
    readonly subjectGroupId: string | null;
  }): Promise<SchoolAdministrationMutationResult>;

  createSubjectGroup(input: {
    readonly schoolUnitId: string;
    readonly name: string;
  }): Promise<SchoolAdministrationMutationResult>;

  updateSubjectGroup(input: {
    readonly schoolUnitId: string;
    readonly subjectGroupId: string;
    readonly expectedRevision: number;
    readonly name?: string;
    readonly status?: SchoolAdministrationSubjectGroupStatus;
  }): Promise<SchoolAdministrationMutationResult>;
}