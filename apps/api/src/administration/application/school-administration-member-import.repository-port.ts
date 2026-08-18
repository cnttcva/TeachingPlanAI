import type {
  SchoolAdministrationAssignableRoleCode,
} from '@teaching-plan-ai/contracts';

import type { SchoolAdministrationRepositorySnapshot } from './school-administration.repository-port';

export interface ImportSchoolAdministrationMemberInputRow {
  readonly email: string;
  readonly displayName: string;
  readonly passwordHash: string;
  readonly roleCodes: readonly SchoolAdministrationAssignableRoleCode[];
  readonly subjectGroupId: string | null;
}

export interface ImportSchoolAdministrationMembersInput {
  readonly schoolUnitId: string;
  readonly members: readonly ImportSchoolAdministrationMemberInputRow[];
}

export type ImportSchoolAdministrationMembersResult =
  | { readonly kind: 'IMPORTED' }
  | { readonly kind: 'EMAIL_EXISTS'; readonly emails: readonly string[] }
  | { readonly kind: 'ROLE_CATALOG_INVALID' }
  | { readonly kind: 'SUBJECT_GROUP_NOT_FOUND' }
  | { readonly kind: 'CONFLICT' };

export interface SchoolAdministrationMemberImportRepository {
  readWorkspace(schoolUnitId: string): Promise<SchoolAdministrationRepositorySnapshot>;

  findExistingUserEmails(emails: readonly string[]): Promise<readonly string[]>;

  importMembers(
    input: ImportSchoolAdministrationMembersInput,
  ): Promise<ImportSchoolAdministrationMembersResult>;
}
