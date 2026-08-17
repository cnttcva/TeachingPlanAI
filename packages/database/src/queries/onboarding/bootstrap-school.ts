import { and, eq, inArray } from 'drizzle-orm';

import type { Database } from '../../client.js';
import { membershipRoleAssignments } from '../../schema/identity-access/membership-role-assignment.js';
import { roles } from '../../schema/identity-access/role.js';
import { schoolUnitMemberships } from '../../schema/identity-access/school-unit-membership.js';
import { userCredentials } from '../../schema/identity-access/user-credential.js';
import { users } from '../../schema/identity-access/user.js';
import { schoolUnits } from '../../schema/organization/school-unit.js';

export interface BootstrapSchoolInput {
  readonly schoolCode: string;
  readonly schoolName: string;
  readonly adminEmail: string;
  readonly adminDisplayName: string;
  readonly adminPasswordHash: string;
  readonly adminRoleCodes: readonly string[];
  readonly now: Date;
}

export type BootstrapSchoolResult =
  | {
      readonly status: 'CREATED';
      readonly schoolUnitId: string;
      readonly userId: string;
      readonly schoolUnitMembershipId: string;
    }
  | { readonly status: 'SCHOOL_EXISTS' }
  | { readonly status: 'USER_EXISTS' }
  | { readonly status: 'ROLE_CATALOG_INVALID' };

export async function bootstrapSchool(
  database: Database,
  input: BootstrapSchoolInput,
): Promise<BootstrapSchoolResult> {
  if (
    input.adminRoleCodes.length === 0 ||
    new Set(input.adminRoleCodes).size !== input.adminRoleCodes.length
  ) {
    return { status: 'ROLE_CATALOG_INVALID' };
  }

  return await database.transaction(async (transaction) => {
    const existingSchools = await transaction
      .select({ id: schoolUnits.id })
      .from(schoolUnits)
      .where(eq(schoolUnits.code, input.schoolCode))
      .limit(1);

    if (existingSchools.length > 0) {
      return { status: 'SCHOOL_EXISTS' } as const;
    }

    const existingUsers = await transaction
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, input.adminEmail))
      .limit(1);

    if (existingUsers.length > 0) {
      return { status: 'USER_EXISTS' } as const;
    }

    const roleRows = await transaction
      .select({ id: roles.id, code: roles.code })
      .from(roles)
      .where(and(eq(roles.status, 'ACTIVE'), inArray(roles.code, [...input.adminRoleCodes])));

    const persistedRoleCodes = new Set(roleRows.map((role) => role.code));

    if (
      roleRows.length !== input.adminRoleCodes.length ||
      input.adminRoleCodes.some((roleCode) => !persistedRoleCodes.has(roleCode))
    ) {
      return { status: 'ROLE_CATALOG_INVALID' } as const;
    }

    const schoolRows = await transaction
      .insert(schoolUnits)
      .values({
        code: input.schoolCode,
        name: input.schoolName,
        status: 'ACTIVE',
        createdAt: input.now,
        updatedAt: input.now,
      })
      .returning({ id: schoolUnits.id });

    const schoolUnit = schoolRows[0];

    if (schoolUnit === undefined) {
      throw new Error('School bootstrap failed to create SchoolUnit.');
    }

    const userRows = await transaction
      .insert(users)
      .values({
        email: input.adminEmail,
        displayName: input.adminDisplayName,
        status: 'ACTIVE',
        createdAt: input.now,
        updatedAt: input.now,
      })
      .returning({ id: users.id });

    const user = userRows[0];

    if (user === undefined) {
      throw new Error('School bootstrap failed to create User.');
    }

    await transaction.insert(userCredentials).values({
      userId: user.id,
      passwordHash: input.adminPasswordHash,
      passwordAlgorithm: 'SCRYPT',
      status: 'ACTIVE',
      passwordChangedAt: input.now,
      createdAt: input.now,
      updatedAt: input.now,
    });

    const membershipRows = await transaction
      .insert(schoolUnitMemberships)
      .values({
        schoolUnitId: schoolUnit.id,
        userId: user.id,
        status: 'ACTIVE',
        joinedAt: input.now,
        endedAt: null,
        createdAt: input.now,
        updatedAt: input.now,
      })
      .returning({ id: schoolUnitMemberships.id });

    const membership = membershipRows[0];

    if (membership === undefined) {
      throw new Error('School bootstrap failed to create SchoolUnitMembership.');
    }

    await transaction.insert(membershipRoleAssignments).values(
      roleRows.map((role) => ({
        schoolUnitMembershipId: membership.id,
        roleId: role.id,
        status: 'ACTIVE' as const,
        assignedAt: input.now,
        revokedAt: null,
        createdAt: input.now,
        updatedAt: input.now,
      })),
    );

    return {
      status: 'CREATED',
      schoolUnitId: schoolUnit.id,
      userId: user.id,
      schoolUnitMembershipId: membership.id,
    } as const;
  });
}
