import {
  type SchoolAdministrationAssignableRoleCode,
  type SchoolAdministrationMember,
  type SchoolAdministrationRole,
  type SchoolAdministrationSubjectGroup,
  schoolAdministrationAssignableRoleCodes,
} from '@teaching-plan-ai/contracts';
import {
  assignSchoolAdministrationMemberSubjectGroup,
  createSchoolAdministrationMember,
  createSchoolAdministrationSubjectGroup,
  importSchoolAdministrationMembers,
  readExistingSchoolAdministrationUserEmails,
  readSchoolAdministrationWorkspace,
  replaceSchoolAdministrationMemberRoles,
  resetSchoolAdministrationMemberPassword,
  updateSchoolAdministrationMemberIdentity,
  updateSchoolAdministrationMembershipStatus,
  updateSchoolAdministrationSubjectGroup,
  type SchoolAdministrationDatabaseMutationResult,
} from '@teaching-plan-ai/database';
import { Injectable } from '@nestjs/common';

import type {
  CreateSchoolAdministrationMemberInput,
  CreateSchoolAdministrationMemberResult,
  SchoolAdministrationMutationResult,
  SchoolAdministrationRepository,
  SchoolAdministrationRepositorySnapshot,
} from '../application/school-administration.repository-port';
import type {
  ImportSchoolAdministrationMembersInput,
  ImportSchoolAdministrationMembersResult,
} from '../application/school-administration-member-import.repository-port';
// eslint-disable-next-line @typescript-eslint/consistent-type-imports -- NestJS dependency injection requires the runtime class.
import { DatabaseService } from '../../infrastructure/database/database.service';

function mapMutationResult(
  result: SchoolAdministrationDatabaseMutationResult,
): SchoolAdministrationMutationResult {
  switch (result.status) {
    case 'UPDATED':
      return { kind: 'UPDATED' };
    case 'NOT_FOUND':
      return { kind: 'NOT_FOUND' };
    case 'STALE':
      return { kind: 'STALE' };
    case 'CONFLICT':
      return { kind: 'CONFLICT' };
    case 'IDENTITY_SHARED':
      return { kind: 'IDENTITY_SHARED' };
    case 'ROLE_CATALOG_INVALID':
      return { kind: 'ROLE_CATALOG_INVALID' };
    case 'SUBJECT_GROUP_NOT_FOUND':
      return { kind: 'SUBJECT_GROUP_NOT_FOUND' };
  }
}

function toRole(row: {
  readonly id: string;
  readonly code: string;
  readonly name: string;
}): SchoolAdministrationRole {
  return {
    id: row.id,
    code: row.code,
    name: row.name,
  };
}

function toSubjectGroup(row: {
  readonly id: string;
  readonly name: string;
  readonly status: 'ACTIVE' | 'ARCHIVED';
  readonly revision: number;
}): SchoolAdministrationSubjectGroup {
  return {
    id: row.id,
    name: row.name,
    status: row.status,
    revision: row.revision,
  };
}

@Injectable()
export class DrizzleSchoolAdministrationRepository implements SchoolAdministrationRepository {
  constructor(private readonly databaseService: DatabaseService) {}

  async readWorkspace(schoolUnitId: string): Promise<SchoolAdministrationRepositorySnapshot> {
    const readModel = await readSchoolAdministrationWorkspace(this.databaseService.database, {
      schoolUnitId,
      assignableRoleCodes: schoolAdministrationAssignableRoleCodes,
    });

    const members: SchoolAdministrationMember[] = readModel.members.map((member) => ({
      membershipId: member.membershipId,
      membershipRevision: member.membershipRevision,
      userRevision: member.userRevision,
      userId: member.userId,
      email: member.email,
      displayName: member.displayName,
      membershipStatus: member.membershipStatus,
      roles: member.roles.map(toRole),
      subjectGroup: member.subjectGroup === null ? null : toSubjectGroup(member.subjectGroup),
    }));

    return {
      assignableRoles: readModel.assignableRoles.map(toRole),
      subjectGroups: readModel.subjectGroups.map(toSubjectGroup),
      members,
    };
  }

  async findExistingUserEmails(emails: readonly string[]): Promise<readonly string[]> {
    return await readExistingSchoolAdministrationUserEmails(this.databaseService.database, emails);
  }

  async importMembers(
    input: ImportSchoolAdministrationMembersInput,
  ): Promise<ImportSchoolAdministrationMembersResult> {
    const result = await importSchoolAdministrationMembers(this.databaseService.database, input);

    switch (result.status) {
      case 'IMPORTED':
        return { kind: 'IMPORTED' };
      case 'EMAIL_EXISTS':
        return { kind: 'EMAIL_EXISTS', emails: result.emails };
      case 'ROLE_CATALOG_INVALID':
        return { kind: 'ROLE_CATALOG_INVALID' };
      case 'SUBJECT_GROUP_NOT_FOUND':
        return { kind: 'SUBJECT_GROUP_NOT_FOUND' };
      case 'CONFLICT':
        return { kind: 'CONFLICT' };
    }
  }
  async createMember(
    input: CreateSchoolAdministrationMemberInput,
  ): Promise<CreateSchoolAdministrationMemberResult> {
    const result = await createSchoolAdministrationMember(this.databaseService.database, input);

    switch (result.status) {
      case 'CREATED':
        return { kind: 'CREATED' };
      case 'EMAIL_EXISTS':
        return { kind: 'EMAIL_EXISTS' };
      case 'ROLE_CATALOG_INVALID':
        return { kind: 'ROLE_CATALOG_INVALID' };
      case 'SUBJECT_GROUP_NOT_FOUND':
        return { kind: 'SUBJECT_GROUP_NOT_FOUND' };
    }
  }

  async updateMemberIdentity(input: {
    readonly schoolUnitId: string;
    readonly membershipId: string;
    readonly email: string;
    readonly displayName: string;
    readonly expectedUserRevision: number;
  }): Promise<SchoolAdministrationMutationResult> {
    const result = await updateSchoolAdministrationMemberIdentity(
      this.databaseService.database,
      input,
    );

    return mapMutationResult(result);
  }

  async resetMemberPassword(input: {
    readonly schoolUnitId: string;
    readonly membershipId: string;
    readonly passwordHash: string;
  }): Promise<SchoolAdministrationMutationResult> {
    const result = await resetSchoolAdministrationMemberPassword(
      this.databaseService.database,
      input,
    );

    return mapMutationResult(result);
  }

  async updateMembershipStatus(input: {
    readonly schoolUnitId: string;
    readonly membershipId: string;
    readonly status: 'ACTIVE' | 'SUSPENDED' | 'ENDED';
    readonly expectedRevision: number;
  }): Promise<SchoolAdministrationMutationResult> {
    const result = await updateSchoolAdministrationMembershipStatus(
      this.databaseService.database,
      input,
    );

    return mapMutationResult(result);
  }

  async replaceMemberRoles(input: {
    readonly schoolUnitId: string;
    readonly membershipId: string;
    readonly roleCodes: readonly SchoolAdministrationAssignableRoleCode[];
  }): Promise<SchoolAdministrationMutationResult> {
    const result = await replaceSchoolAdministrationMemberRoles(this.databaseService.database, {
      ...input,
      managedRoleCodes: schoolAdministrationAssignableRoleCodes,
    });

    return mapMutationResult(result);
  }

  async assignMemberSubjectGroup(input: {
    readonly schoolUnitId: string;
    readonly membershipId: string;
    readonly subjectGroupId: string | null;
  }): Promise<SchoolAdministrationMutationResult> {
    const result = await assignSchoolAdministrationMemberSubjectGroup(
      this.databaseService.database,
      input,
    );

    return mapMutationResult(result);
  }

  async createSubjectGroup(input: {
    readonly schoolUnitId: string;
    readonly name: string;
  }): Promise<SchoolAdministrationMutationResult> {
    const result = await createSchoolAdministrationSubjectGroup(
      this.databaseService.database,
      input,
    );

    return mapMutationResult(result);
  }

  async updateSubjectGroup(input: {
    readonly schoolUnitId: string;
    readonly subjectGroupId: string;
    readonly expectedRevision: number;
    readonly name?: string;
    readonly status?: 'ACTIVE' | 'ARCHIVED';
  }): Promise<SchoolAdministrationMutationResult> {
    const result = await updateSchoolAdministrationSubjectGroup(
      this.databaseService.database,
      input,
    );

    return mapMutationResult(result);
  }
}