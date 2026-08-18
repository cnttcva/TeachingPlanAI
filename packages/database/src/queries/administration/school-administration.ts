import { and, asc, eq, inArray, isNull, ne, sql } from 'drizzle-orm';

import type { Database } from '../../client.js';
import { membershipRoleAssignments } from '../../schema/identity-access/membership-role-assignment.js';
import { roles } from '../../schema/identity-access/role.js';
import { schoolUnitMemberships } from '../../schema/identity-access/school-unit-membership.js';
import { userCredentials } from '../../schema/identity-access/user-credential.js';
import { userSessions } from '../../schema/identity-access/user-session.js';
import { users } from '../../schema/identity-access/user.js';
import {
  subjectGroupMemberships,
  subjectGroups,
} from '../../schema/organization/subject-group.js';

export interface SchoolAdministrationDatabaseRole {
  readonly id: string;
  readonly code: string;
  readonly name: string;
}

export interface SchoolAdministrationDatabaseSubjectGroup {
  readonly id: string;
  readonly name: string;
  readonly status: 'ACTIVE' | 'ARCHIVED';
  readonly revision: number;
}

export interface SchoolAdministrationDatabaseMember {
  readonly membershipId: string;
  readonly membershipRevision: number;
  readonly userRevision: number;
  readonly userId: string;
  readonly email: string;
  readonly displayName: string;
  readonly membershipStatus: 'ACTIVE' | 'SUSPENDED' | 'ENDED';
  readonly roles: readonly SchoolAdministrationDatabaseRole[];
  readonly subjectGroup: SchoolAdministrationDatabaseSubjectGroup | null;
}

export interface SchoolAdministrationDatabaseWorkspace {
  readonly assignableRoles: readonly SchoolAdministrationDatabaseRole[];
  readonly subjectGroups: readonly SchoolAdministrationDatabaseSubjectGroup[];
  readonly members: readonly SchoolAdministrationDatabaseMember[];
}

export interface ReadSchoolAdministrationWorkspaceInput {
  readonly schoolUnitId: string;
  readonly assignableRoleCodes: readonly string[];
}

export interface CreateSchoolAdministrationMemberDatabaseInput {
  readonly schoolUnitId: string;
  readonly email: string;
  readonly displayName: string;
  readonly passwordHash: string;
  readonly roleCodes: readonly string[];
  readonly subjectGroupId: string | null;
}

export type CreateSchoolAdministrationMemberDatabaseResult =
  | { readonly status: 'CREATED' }
  | { readonly status: 'EMAIL_EXISTS' }
  | { readonly status: 'ROLE_CATALOG_INVALID' }
  | { readonly status: 'SUBJECT_GROUP_NOT_FOUND' };

export type SchoolAdministrationDatabaseMutationResult =
  | { readonly status: 'UPDATED' }
  | { readonly status: 'NOT_FOUND' }
  | { readonly status: 'STALE' }
  | { readonly status: 'CONFLICT' }
  | { readonly status: 'IDENTITY_SHARED' }
  | { readonly status: 'ROLE_CATALOG_INVALID' }
  | { readonly status: 'SUBJECT_GROUP_NOT_FOUND' };

function isUniqueViolation(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error as { readonly code?: unknown }).code === '23505'
  );
}

export async function readSchoolAdministrationWorkspace(
  database: Database,
  input: ReadSchoolAdministrationWorkspaceInput,
): Promise<SchoolAdministrationDatabaseWorkspace> {
  const [memberRows, subjectGroupRows] = await Promise.all([
    database
      .select({
        membershipId: schoolUnitMemberships.id,
        membershipRevision: schoolUnitMemberships.revision,
        membershipStatus: schoolUnitMemberships.status,
        userRevision: users.revision,
        userId: users.id,
        email: users.email,
        displayName: users.displayName,
      })
      .from(schoolUnitMemberships)
      .innerJoin(users, eq(users.id, schoolUnitMemberships.userId))
      .where(eq(schoolUnitMemberships.schoolUnitId, input.schoolUnitId))
      .orderBy(asc(users.displayName), asc(users.email)),
    database
      .select({
        id: subjectGroups.id,
        name: subjectGroups.name,
        status: subjectGroups.status,
        revision: subjectGroups.revision,
      })
      .from(subjectGroups)
      .where(eq(subjectGroups.schoolUnitId, input.schoolUnitId))
      .orderBy(asc(subjectGroups.name)),
  ]);

  const assignableRoleRows =
    input.assignableRoleCodes.length === 0
      ? []
      : await database
          .select({
            id: roles.id,
            code: roles.code,
            name: roles.name,
          })
          .from(roles)
          .where(
            and(
              eq(roles.status, 'ACTIVE'),
              inArray(roles.code, [...input.assignableRoleCodes]),
            ),
          )
          .orderBy(asc(roles.name));

  const membershipIds = memberRows.map((row) => row.membershipId);

  let activeRoleRows: Array<{
    membershipId: string;
    id: string;
    code: string;
    name: string;
  }> = [];

  let activeGroupRows: Array<{
    membershipId: string;
    id: string;
    name: string;
    status: 'ACTIVE' | 'ARCHIVED';
    revision: number;
  }> = [];

  if (membershipIds.length > 0) {
    [activeRoleRows, activeGroupRows] = await Promise.all([
      database
        .select({
          membershipId: membershipRoleAssignments.schoolUnitMembershipId,
          id: roles.id,
          code: roles.code,
          name: roles.name,
        })
        .from(membershipRoleAssignments)
        .innerJoin(roles, eq(roles.id, membershipRoleAssignments.roleId))
        .where(
          and(
            inArray(membershipRoleAssignments.schoolUnitMembershipId, membershipIds),
            eq(membershipRoleAssignments.status, 'ACTIVE'),
            isNull(membershipRoleAssignments.revokedAt),
            eq(roles.status, 'ACTIVE'),
          ),
        )
        .orderBy(asc(roles.name)),
      database
        .select({
          membershipId: subjectGroupMemberships.schoolUnitMembershipId,
          id: subjectGroups.id,
          name: subjectGroups.name,
          status: subjectGroups.status,
          revision: subjectGroups.revision,
        })
        .from(subjectGroupMemberships)
        .innerJoin(subjectGroups, eq(subjectGroups.id, subjectGroupMemberships.subjectGroupId))
        .where(
          and(
            inArray(subjectGroupMemberships.schoolUnitMembershipId, membershipIds),
            eq(subjectGroupMemberships.status, 'ACTIVE'),
            isNull(subjectGroupMemberships.endedAt),
          ),
        ),
    ]);
  }

  const rolesByMembership = new Map<string, SchoolAdministrationDatabaseRole[]>();

  for (const row of activeRoleRows) {
    const list = rolesByMembership.get(row.membershipId) ?? [];

    list.push({
      id: row.id,
      code: row.code,
      name: row.name,
    });

    rolesByMembership.set(row.membershipId, list);
  }

  const groupByMembership = new Map<string, SchoolAdministrationDatabaseSubjectGroup>();

  for (const row of activeGroupRows) {
    groupByMembership.set(row.membershipId, {
      id: row.id,
      name: row.name,
      status: row.status,
      revision: row.revision,
    });
  }

  return {
    assignableRoles: assignableRoleRows,
    subjectGroups: subjectGroupRows,
    members: memberRows.map((row) => ({
      membershipId: row.membershipId,
      membershipRevision: row.membershipRevision,
      userRevision: row.userRevision,
      userId: row.userId,
      email: row.email,
      displayName: row.displayName,
      membershipStatus: row.membershipStatus,
      roles: rolesByMembership.get(row.membershipId) ?? [],
      subjectGroup: groupByMembership.get(row.membershipId) ?? null,
    })),
  };
}

export async function createSchoolAdministrationMember(
  database: Database,
  input: CreateSchoolAdministrationMemberDatabaseInput,
): Promise<CreateSchoolAdministrationMemberDatabaseResult> {
  if (input.roleCodes.length === 0 || new Set(input.roleCodes).size !== input.roleCodes.length) {
    return { status: 'ROLE_CATALOG_INVALID' };
  }

  try {
    return await database.transaction(async (transaction) => {
      const existingUser = await transaction
        .select({ id: users.id })
        .from(users)
        .where(eq(users.email, input.email))
        .limit(1);

      if (existingUser.length > 0) {
        return { status: 'EMAIL_EXISTS' } as const;
      }

      const roleRows = await transaction
        .select({
          id: roles.id,
          code: roles.code,
        })
        .from(roles)
        .where(
          and(
            eq(roles.status, 'ACTIVE'),
            inArray(roles.code, [...input.roleCodes]),
          ),
        );

      if (roleRows.length !== input.roleCodes.length) {
        return { status: 'ROLE_CATALOG_INVALID' } as const;
      }

      if (input.subjectGroupId !== null) {
        const groupRows = await transaction
          .select({ id: subjectGroups.id })
          .from(subjectGroups)
          .where(
            and(
              eq(subjectGroups.id, input.subjectGroupId),
              eq(subjectGroups.schoolUnitId, input.schoolUnitId),
              eq(subjectGroups.status, 'ACTIVE'),
            ),
          )
          .limit(1);

        if (groupRows.length !== 1) {
          return { status: 'SUBJECT_GROUP_NOT_FOUND' } as const;
        }
      }

      const insertedUsers = await transaction
        .insert(users)
        .values({
          email: input.email,
          displayName: input.displayName,
          status: 'ACTIVE',
        })
        .returning({ id: users.id });

      const createdUser = insertedUsers[0];

      if (createdUser === undefined) {
        throw new Error('Không tạo được user.');
      }

      await transaction.insert(userCredentials).values({
        userId: createdUser.id,
        passwordHash: input.passwordHash,
        passwordAlgorithm: 'SCRYPT',
        status: 'ACTIVE',
        passwordChangedAt: new Date(),
      });

      const insertedMemberships = await transaction
        .insert(schoolUnitMemberships)
        .values({
          schoolUnitId: input.schoolUnitId,
          userId: createdUser.id,
          status: 'ACTIVE',
        })
        .returning({ id: schoolUnitMemberships.id });

      const createdMembership = insertedMemberships[0];

      if (createdMembership === undefined) {
        throw new Error('Không tạo được school membership.');
      }

      await transaction.insert(membershipRoleAssignments).values(
        roleRows.map((role) => ({
          schoolUnitMembershipId: createdMembership.id,
          roleId: role.id,
          status: 'ACTIVE' as const,
        })),
      );

      if (input.subjectGroupId !== null) {
        await transaction.insert(subjectGroupMemberships).values({
          subjectGroupId: input.subjectGroupId,
          schoolUnitMembershipId: createdMembership.id,
          status: 'ACTIVE',
        });
      }

      return { status: 'CREATED' } as const;
    });
  } catch (error) {
    if (isUniqueViolation(error)) {
      return { status: 'EMAIL_EXISTS' };
    }

    throw error;
  }
}

export interface ImportSchoolAdministrationMemberDatabaseRow {
  readonly email: string;
  readonly displayName: string;
  readonly passwordHash: string;
  readonly roleCodes: readonly string[];
  readonly subjectGroupId: string | null;
}

export interface ImportSchoolAdministrationMembersDatabaseInput {
  readonly schoolUnitId: string;
  readonly members: readonly ImportSchoolAdministrationMemberDatabaseRow[];
}

export type ImportSchoolAdministrationMembersDatabaseResult =
  | { readonly status: 'IMPORTED' }
  | { readonly status: 'EMAIL_EXISTS'; readonly emails: readonly string[] }
  | { readonly status: 'ROLE_CATALOG_INVALID' }
  | { readonly status: 'SUBJECT_GROUP_NOT_FOUND' }
  | { readonly status: 'CONFLICT' };

export async function readExistingSchoolAdministrationUserEmails(
  database: Database,
  emails: readonly string[],
): Promise<readonly string[]> {
  if (emails.length === 0) {
    return [];
  }

  const rows = await database
    .select({ email: users.email })
    .from(users)
    .where(inArray(users.email, [...emails]));

  return rows.map((row) => row.email);
}

export async function importSchoolAdministrationMembers(
  database: Database,
  input: ImportSchoolAdministrationMembersDatabaseInput,
): Promise<ImportSchoolAdministrationMembersDatabaseResult> {
  if (
    input.members.length === 0 ||
    new Set(input.members.map((member) => member.email)).size !== input.members.length
  ) {
    return { status: 'CONFLICT' };
  }

  try {
    return await database.transaction(async (transaction) => {
      const emails = input.members.map((member) => member.email);

      const existingRows = await transaction
        .select({ email: users.email })
        .from(users)
        .where(inArray(users.email, emails));

      if (existingRows.length > 0) {
        return {
          status: 'EMAIL_EXISTS',
          emails: existingRows.map((row) => row.email),
        } as const;
      }

      const requestedRoleCodes = [
        ...new Set(input.members.flatMap((member) => [...member.roleCodes])),
      ];

      if (
        requestedRoleCodes.length === 0 ||
        input.members.some(
          (member) =>
            member.roleCodes.length === 0 ||
            new Set(member.roleCodes).size !== member.roleCodes.length,
        )
      ) {
        return { status: 'ROLE_CATALOG_INVALID' } as const;
      }

      const roleRows = await transaction
        .select({
          id: roles.id,
          code: roles.code,
        })
        .from(roles)
        .where(
          and(
            eq(roles.status, 'ACTIVE'),
            inArray(roles.code, requestedRoleCodes),
          ),
        );

      if (roleRows.length !== requestedRoleCodes.length) {
        return { status: 'ROLE_CATALOG_INVALID' } as const;
      }

      const requestedSubjectGroupIds = [
        ...new Set(
          input.members
            .map((member) => member.subjectGroupId)
            .filter((value): value is string => value !== null),
        ),
      ];

      if (requestedSubjectGroupIds.length > 0) {
        const groupRows = await transaction
          .select({ id: subjectGroups.id })
          .from(subjectGroups)
          .where(
            and(
              eq(subjectGroups.schoolUnitId, input.schoolUnitId),
              eq(subjectGroups.status, 'ACTIVE'),
              inArray(subjectGroups.id, requestedSubjectGroupIds),
            ),
          );

        if (groupRows.length !== requestedSubjectGroupIds.length) {
          return { status: 'SUBJECT_GROUP_NOT_FOUND' } as const;
        }
      }

      const insertedUsers = await transaction
        .insert(users)
        .values(
          input.members.map((member) => ({
            email: member.email,
            displayName: member.displayName,
            status: 'ACTIVE' as const,
          })),
        )
        .returning({
          id: users.id,
          email: users.email,
        });

      if (insertedUsers.length !== input.members.length) {
        throw new Error('Không tạo đủ user trong batch import.');
      }

      const userIdByEmail = new Map(insertedUsers.map((row) => [row.email, row.id] as const));
      const changedAt = new Date();

      await transaction.insert(userCredentials).values(
        input.members.map((member) => {
          const userId = userIdByEmail.get(member.email);

          if (userId === undefined) {
            throw new Error('Không ánh xạ được user vừa tạo trong batch import.');
          }

          return {
            userId,
            passwordHash: member.passwordHash,
            passwordAlgorithm: 'SCRYPT' as const,
            status: 'ACTIVE' as const,
            passwordChangedAt: changedAt,
          };
        }),
      );

      const insertedMemberships = await transaction
        .insert(schoolUnitMemberships)
        .values(
          input.members.map((member) => {
            const userId = userIdByEmail.get(member.email);

            if (userId === undefined) {
              throw new Error('Không ánh xạ được user cho school membership.');
            }

            return {
              schoolUnitId: input.schoolUnitId,
              userId,
              status: 'ACTIVE' as const,
            };
          }),
        )
        .returning({
          id: schoolUnitMemberships.id,
          userId: schoolUnitMemberships.userId,
        });

      if (insertedMemberships.length !== input.members.length) {
        throw new Error('Không tạo đủ school membership trong batch import.');
      }

      const membershipIdByUserId = new Map(
        insertedMemberships.map((row) => [row.userId, row.id] as const),
      );
      const roleIdByCode = new Map(roleRows.map((row) => [row.code, row.id] as const));

      const roleAssignments = input.members.flatMap((member) => {
        const userId = userIdByEmail.get(member.email);

        if (userId === undefined) {
          throw new Error('Không ánh xạ được user khi tạo role assignment.');
        }

        const membershipId = membershipIdByUserId.get(userId);

        if (membershipId === undefined) {
          throw new Error('Không ánh xạ được membership khi tạo role assignment.');
        }

        return member.roleCodes.map((roleCode) => {
          const roleId = roleIdByCode.get(roleCode);

          if (roleId === undefined) {
            throw new Error('Không ánh xạ được role khi import thành viên.');
          }

          return {
            schoolUnitMembershipId: membershipId,
            roleId,
            status: 'ACTIVE' as const,
          };
        });
      });

      await transaction.insert(membershipRoleAssignments).values(roleAssignments);

      const subjectGroupAssignments = input.members.flatMap((member) => {
        if (member.subjectGroupId === null) {
          return [];
        }

        const userId = userIdByEmail.get(member.email);

        if (userId === undefined) {
          throw new Error('Không ánh xạ được user khi gán tổ chuyên môn.');
        }

        const membershipId = membershipIdByUserId.get(userId);

        if (membershipId === undefined) {
          throw new Error('Không ánh xạ được membership khi gán tổ chuyên môn.');
        }

        return [
          {
            subjectGroupId: member.subjectGroupId,
            schoolUnitMembershipId: membershipId,
            status: 'ACTIVE' as const,
          },
        ];
      });

      if (subjectGroupAssignments.length > 0) {
        await transaction.insert(subjectGroupMemberships).values(subjectGroupAssignments);
      }

      return { status: 'IMPORTED' } as const;
    });
  } catch (error) {
    if (isUniqueViolation(error)) {
      return { status: 'CONFLICT' };
    }

    throw error;
  }
}

export async function updateSchoolAdministrationMemberIdentity(
  database: Database,
  input: {
    readonly schoolUnitId: string;
    readonly membershipId: string;
    readonly email: string;
    readonly displayName: string;
    readonly expectedUserRevision: number;
  },
): Promise<SchoolAdministrationDatabaseMutationResult> {
  try {
    return await database.transaction(async (transaction) => {
      const membershipRows = await transaction
        .select({ userId: schoolUnitMemberships.userId })
        .from(schoolUnitMemberships)
        .where(
          and(
            eq(schoolUnitMemberships.id, input.membershipId),
            eq(schoolUnitMemberships.schoolUnitId, input.schoolUnitId),
          ),
        )
        .limit(1);

      const membership = membershipRows[0];

      if (membership === undefined) {
        return { status: 'NOT_FOUND' } as const;
      }

      const otherSchoolMembershipRows = await transaction
        .select({ id: schoolUnitMemberships.id })
        .from(schoolUnitMemberships)
        .where(
          and(
            eq(schoolUnitMemberships.userId, membership.userId),
            ne(schoolUnitMemberships.schoolUnitId, input.schoolUnitId),
          ),
        )
        .limit(1);

      if (otherSchoolMembershipRows.length > 0) {
        return { status: 'IDENTITY_SHARED' } as const;
      }

      const userRows = await transaction
        .select({ revision: users.revision })
        .from(users)
        .where(eq(users.id, membership.userId))
        .limit(1);

      const user = userRows[0];

      if (user === undefined) {
        return { status: 'NOT_FOUND' } as const;
      }

      if (user.revision !== input.expectedUserRevision) {
        return { status: 'STALE' } as const;
      }

      const updatedRows = await transaction
        .update(users)
        .set({
          email: input.email,
          displayName: input.displayName,
          revision: sql`${users.revision} + 1`,
          updatedAt: sql`now()`,
        })
        .where(and(eq(users.id, membership.userId), eq(users.revision, input.expectedUserRevision)))
        .returning({ id: users.id });

      return updatedRows.length === 1 ? ({ status: 'UPDATED' } as const) : ({ status: 'STALE' } as const);
    });
  } catch (error) {
    if (isUniqueViolation(error)) {
      return { status: 'CONFLICT' };
    }

    throw error;
  }
}

export async function resetSchoolAdministrationMemberPassword(
  database: Database,
  input: {
    readonly schoolUnitId: string;
    readonly membershipId: string;
    readonly passwordHash: string;
  },
): Promise<SchoolAdministrationDatabaseMutationResult> {
  return await database.transaction(async (transaction) => {
    const membershipRows = await transaction
      .select({ userId: schoolUnitMemberships.userId })
      .from(schoolUnitMemberships)
      .where(
        and(
          eq(schoolUnitMemberships.id, input.membershipId),
          eq(schoolUnitMemberships.schoolUnitId, input.schoolUnitId),
          ne(schoolUnitMemberships.status, 'ENDED'),
        ),
      )
      .limit(1);

    const membership = membershipRows[0];

    if (membership === undefined) {
      return { status: 'NOT_FOUND' } as const;
    }

    const otherSchoolMembershipRows = await transaction
      .select({ id: schoolUnitMemberships.id })
      .from(schoolUnitMemberships)
      .where(
        and(
          eq(schoolUnitMemberships.userId, membership.userId),
          ne(schoolUnitMemberships.schoolUnitId, input.schoolUnitId),
        ),
      )
      .limit(1);

    if (otherSchoolMembershipRows.length > 0) {
      return { status: 'IDENTITY_SHARED' } as const;
    }

    const credentialRows = await transaction
      .select({
        id: userCredentials.id,
        revision: userCredentials.revision,
        status: userCredentials.status,
        passwordAlgorithm: userCredentials.passwordAlgorithm,
      })
      .from(userCredentials)
      .where(eq(userCredentials.userId, membership.userId))
      .limit(1);

    const credential = credentialRows[0];

    if (credential === undefined) {
      return { status: 'NOT_FOUND' } as const;
    }

    if (credential.status !== 'ACTIVE' || credential.passwordAlgorithm !== 'SCRYPT') {
      return { status: 'CONFLICT' } as const;
    }

    const changedAt = new Date();
    const updatedCredentials = await transaction
      .update(userCredentials)
      .set({
        passwordHash: input.passwordHash,
        passwordAlgorithm: 'SCRYPT',
        status: 'ACTIVE',
        passwordChangedAt: changedAt,
        revision: sql`${userCredentials.revision} + 1`,
        updatedAt: changedAt,
      })
      .where(
        and(
          eq(userCredentials.id, credential.id),
          eq(userCredentials.revision, credential.revision),
          eq(userCredentials.status, 'ACTIVE'),
        ),
      )
      .returning({ id: userCredentials.id });

    if (updatedCredentials.length !== 1) {
      return { status: 'STALE' } as const;
    }

    const userMembershipRows = await transaction
      .select({ id: schoolUnitMemberships.id })
      .from(schoolUnitMemberships)
      .where(eq(schoolUnitMemberships.userId, membership.userId));

    const userMembershipIds = userMembershipRows.map((row) => row.id);

    if (userMembershipIds.length > 0) {
      await transaction
        .update(userSessions)
        .set({
          status: 'REVOKED',
          revokedAt: changedAt,
          revision: sql`${userSessions.revision} + 1`,
          updatedAt: changedAt,
        })
        .where(
          and(
            inArray(userSessions.schoolUnitMembershipId, userMembershipIds),
            eq(userSessions.status, 'ACTIVE'),
            isNull(userSessions.revokedAt),
          ),
        );
    }

    return { status: 'UPDATED' } as const;
  });
}

export async function updateSchoolAdministrationMembershipStatus(
  database: Database,
  input: {
    readonly schoolUnitId: string;
    readonly membershipId: string;
    readonly status: 'ACTIVE' | 'SUSPENDED' | 'ENDED';
    readonly expectedRevision: number;
  },
): Promise<SchoolAdministrationDatabaseMutationResult> {
  return await database.transaction(async (transaction) => {
    const existingRows = await transaction
      .select({
        id: schoolUnitMemberships.id,
        revision: schoolUnitMemberships.revision,
      })
      .from(schoolUnitMemberships)
      .where(
        and(
          eq(schoolUnitMemberships.id, input.membershipId),
          eq(schoolUnitMemberships.schoolUnitId, input.schoolUnitId),
        ),
      )
      .limit(1);

    const existing = existingRows[0];

    if (existing === undefined) {
      return { status: 'NOT_FOUND' } as const;
    }

    if (existing.revision !== input.expectedRevision) {
      return { status: 'STALE' } as const;
    }

    const changedAt = new Date();
    const updatedRows = await transaction
      .update(schoolUnitMemberships)
      .set({
        status: input.status,
        endedAt: input.status === 'ENDED' ? changedAt : null,
        revision: sql`${schoolUnitMemberships.revision} + 1`,
        updatedAt: changedAt,
      })
      .where(
        and(
          eq(schoolUnitMemberships.id, input.membershipId),
          eq(schoolUnitMemberships.schoolUnitId, input.schoolUnitId),
          eq(schoolUnitMemberships.revision, input.expectedRevision),
        ),
      )
      .returning({ id: schoolUnitMemberships.id });

    if (updatedRows.length !== 1) {
      return { status: 'STALE' } as const;
    }

    if (input.status !== 'ACTIVE') {
      await transaction
        .update(userSessions)
        .set({
          status: 'REVOKED',
          revokedAt: changedAt,
          revision: sql`${userSessions.revision} + 1`,
          updatedAt: changedAt,
        })
        .where(
          and(
            eq(userSessions.schoolUnitMembershipId, input.membershipId),
            eq(userSessions.status, 'ACTIVE'),
            isNull(userSessions.revokedAt),
          ),
        );
    }

    return { status: 'UPDATED' } as const;
  });
}
export async function replaceSchoolAdministrationMemberRoles(
  database: Database,
  input: {
    readonly schoolUnitId: string;
    readonly membershipId: string;
    readonly roleCodes: readonly string[];
    readonly managedRoleCodes: readonly string[];
  },
): Promise<SchoolAdministrationDatabaseMutationResult> {
  const managedRoleCodeSet = new Set(input.managedRoleCodes);

  if (
    input.roleCodes.length === 0 ||
    new Set(input.roleCodes).size !== input.roleCodes.length ||
    input.roleCodes.some((roleCode) => !managedRoleCodeSet.has(roleCode))
  ) {
    return { status: 'ROLE_CATALOG_INVALID' };
  }

  return await database.transaction(async (transaction) => {
    const membershipRows = await transaction
      .select({ id: schoolUnitMemberships.id })
      .from(schoolUnitMemberships)
      .where(
        and(
          eq(schoolUnitMemberships.id, input.membershipId),
          eq(schoolUnitMemberships.schoolUnitId, input.schoolUnitId),
          ne(schoolUnitMemberships.status, 'ENDED'),
        ),
      )
      .limit(1);

    if (membershipRows.length !== 1) {
      return { status: 'NOT_FOUND' };
    }

    const roleRows = await transaction
      .select({
        id: roles.id,
        code: roles.code,
      })
      .from(roles)
      .where(
        and(
          eq(roles.status, 'ACTIVE'),
          inArray(roles.code, [...input.roleCodes]),
        ),
      );

    if (roleRows.length !== input.roleCodes.length) {
      return { status: 'ROLE_CATALOG_INVALID' };
    }

    const currentManagedRows =
      input.managedRoleCodes.length === 0
        ? []
        : await transaction
            .select({
              assignmentId: membershipRoleAssignments.id,
              code: roles.code,
            })
            .from(membershipRoleAssignments)
            .innerJoin(roles, eq(roles.id, membershipRoleAssignments.roleId))
            .where(
              and(
                eq(membershipRoleAssignments.schoolUnitMembershipId, input.membershipId),
                eq(membershipRoleAssignments.status, 'ACTIVE'),
                isNull(membershipRoleAssignments.revokedAt),
                inArray(roles.code, [...input.managedRoleCodes]),
              ),
            );

    const desiredCodes = new Set(input.roleCodes);
    const currentCodes = new Set(currentManagedRows.map((row) => row.code));
    const revokeIds = currentManagedRows
      .filter((row) => !desiredCodes.has(row.code))
      .map((row) => row.assignmentId);
    const missingRoleRows = roleRows.filter((row) => !currentCodes.has(row.code));

    if (revokeIds.length > 0) {
      await transaction
        .update(membershipRoleAssignments)
        .set({
          status: 'REVOKED',
          revokedAt: sql`now()`,
          revision: sql`${membershipRoleAssignments.revision} + 1`,
          updatedAt: sql`now()`,
        })
        .where(inArray(membershipRoleAssignments.id, revokeIds));
    }

    if (missingRoleRows.length > 0) {
      await transaction.insert(membershipRoleAssignments).values(
        missingRoleRows.map((role) => ({
          schoolUnitMembershipId: input.membershipId,
          roleId: role.id,
          status: 'ACTIVE' as const,
        })),
      );
    }

    return { status: 'UPDATED' };
  });
}

export async function assignSchoolAdministrationMemberSubjectGroup(
  database: Database,
  input: {
    readonly schoolUnitId: string;
    readonly membershipId: string;
    readonly subjectGroupId: string | null;
  },
): Promise<SchoolAdministrationDatabaseMutationResult> {
  return await database.transaction(async (transaction) => {
    const membershipRows = await transaction
      .select({ id: schoolUnitMemberships.id })
      .from(schoolUnitMemberships)
      .where(
        and(
          eq(schoolUnitMemberships.id, input.membershipId),
          eq(schoolUnitMemberships.schoolUnitId, input.schoolUnitId),
          ne(schoolUnitMemberships.status, 'ENDED'),
        ),
      )
      .limit(1);

    if (membershipRows.length !== 1) {
      return { status: 'NOT_FOUND' };
    }

    if (input.subjectGroupId !== null) {
      const groupRows = await transaction
        .select({ id: subjectGroups.id })
        .from(subjectGroups)
        .where(
          and(
            eq(subjectGroups.id, input.subjectGroupId),
            eq(subjectGroups.schoolUnitId, input.schoolUnitId),
            eq(subjectGroups.status, 'ACTIVE'),
          ),
        )
        .limit(1);

      if (groupRows.length !== 1) {
        return { status: 'SUBJECT_GROUP_NOT_FOUND' };
      }
    }

    const currentRows = await transaction
      .select({
        id: subjectGroupMemberships.id,
        subjectGroupId: subjectGroupMemberships.subjectGroupId,
      })
      .from(subjectGroupMemberships)
      .where(
        and(
          eq(subjectGroupMemberships.schoolUnitMembershipId, input.membershipId),
          eq(subjectGroupMemberships.status, 'ACTIVE'),
          isNull(subjectGroupMemberships.endedAt),
        ),
      );

    if (
      currentRows.length === 1 &&
      input.subjectGroupId !== null &&
      currentRows[0]?.subjectGroupId === input.subjectGroupId
    ) {
      return { status: 'UPDATED' };
    }

    if (currentRows.length > 0) {
      await transaction
        .update(subjectGroupMemberships)
        .set({
          status: 'ENDED',
          endedAt: sql`now()`,
          revision: sql`${subjectGroupMemberships.revision} + 1`,
          updatedAt: sql`now()`,
        })
        .where(
          inArray(
            subjectGroupMemberships.id,
            currentRows.map((row) => row.id),
          ),
        );
    }

    if (input.subjectGroupId !== null) {
      await transaction.insert(subjectGroupMemberships).values({
        subjectGroupId: input.subjectGroupId,
        schoolUnitMembershipId: input.membershipId,
        status: 'ACTIVE',
      });
    }

    return { status: 'UPDATED' };
  });
}

export async function createSchoolAdministrationSubjectGroup(
  database: Database,
  input: {
    readonly schoolUnitId: string;
    readonly name: string;
  },
): Promise<SchoolAdministrationDatabaseMutationResult> {
  try {
    await database.insert(subjectGroups).values({
      schoolUnitId: input.schoolUnitId,
      name: input.name,
      status: 'ACTIVE',
    });

    return { status: 'UPDATED' };
  } catch (error) {
    if (isUniqueViolation(error)) {
      return { status: 'CONFLICT' };
    }

    throw error;
  }
}

export async function updateSchoolAdministrationSubjectGroup(
  database: Database,
  input: {
    readonly schoolUnitId: string;
    readonly subjectGroupId: string;
    readonly expectedRevision: number;
    readonly name?: string;
    readonly status?: 'ACTIVE' | 'ARCHIVED';
  },
): Promise<SchoolAdministrationDatabaseMutationResult> {
  try {
    return await database.transaction(async (transaction) => {
      const existingRows = await transaction
        .select({
          id: subjectGroups.id,
          revision: subjectGroups.revision,
        })
        .from(subjectGroups)
        .where(
          and(
            eq(subjectGroups.id, input.subjectGroupId),
            eq(subjectGroups.schoolUnitId, input.schoolUnitId),
          ),
        )
        .limit(1);

      const existing = existingRows[0];

      if (existing === undefined) {
        return { status: 'NOT_FOUND' };
      }

      if (existing.revision !== input.expectedRevision) {
        return { status: 'STALE' };
      }

      const updatedRows = await transaction
        .update(subjectGroups)
        .set({
          ...(input.name === undefined ? {} : { name: input.name }),
          ...(input.status === undefined ? {} : { status: input.status }),
          revision: sql`${subjectGroups.revision} + 1`,
          updatedAt: sql`now()`,
        })
        .where(
          and(
            eq(subjectGroups.id, input.subjectGroupId),
            eq(subjectGroups.schoolUnitId, input.schoolUnitId),
            eq(subjectGroups.revision, input.expectedRevision),
          ),
        )
        .returning({ id: subjectGroups.id });

      if (updatedRows.length !== 1) {
        return { status: 'STALE' };
      }

      if (input.status === 'ARCHIVED') {
        await transaction
          .update(subjectGroupMemberships)
          .set({
            status: 'ENDED',
            endedAt: sql`now()`,
            revision: sql`${subjectGroupMemberships.revision} + 1`,
            updatedAt: sql`now()`,
          })
          .where(
            and(
              eq(subjectGroupMemberships.subjectGroupId, input.subjectGroupId),
              eq(subjectGroupMemberships.status, 'ACTIVE'),
              isNull(subjectGroupMemberships.endedAt),
            ),
          );
      }

      return { status: 'UPDATED' };
    });
  } catch (error) {
    if (isUniqueViolation(error)) {
      return { status: 'CONFLICT' };
    }

    throw error;
  }
}