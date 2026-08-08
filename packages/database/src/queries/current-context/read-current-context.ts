import { and, asc, eq, isNull } from 'drizzle-orm';

import type { Database } from '../../client.js';
import { membershipRoleAssignments } from '../../schema/identity-access/membership-role-assignment.js';
import { roles } from '../../schema/identity-access/role.js';
import { schoolUnitMemberships } from '../../schema/identity-access/school-unit-membership.js';
import { users } from '../../schema/identity-access/user.js';
import { schoolUnits } from '../../schema/organization/school-unit.js';

export interface ReadCurrentContextInput {
  readonly schoolUnitMembershipId: string;
  readonly userId: string;
  readonly schoolUnitId: string;
}

export interface CurrentContextReadModel {
  readonly schoolUnit: {
    readonly id: string;
    readonly code: string;
    readonly name: string;
    readonly status: 'ACTIVE';
  };

  readonly user: {
    readonly id: string;
    readonly email: string;
    readonly displayName: string;
    readonly status: 'ACTIVE';
  };

  readonly membership: {
    readonly id: string;
    readonly status: 'ACTIVE';
    readonly joinedAt: Date;
  };

  readonly roles: readonly {
    readonly id: string;
    readonly code: string;
    readonly name: string;
    readonly status: 'ACTIVE';
  }[];
}

/**
 * Đọc Current Context của đúng identity tuple do Authentication layer suy ra.
 *
 * Client không được cung cấp trực tiếp các ID này. API sẽ truyền chúng từ
 * AuthenticatedPrincipal sau khi SessionResolverService xác thực session.
 *
 * Core context được đọc độc lập với role assignments để một membership hợp lệ
 * nhưng chưa có role vẫn có Current Context với roles = [].
 */
export async function readCurrentContext(
  database: Database,
  input: ReadCurrentContextInput,
): Promise<CurrentContextReadModel | null> {
  const contextRows = await database
    .select({
      schoolUnitId: schoolUnits.id,
      schoolUnitCode: schoolUnits.code,
      schoolUnitName: schoolUnits.name,
      userId: users.id,
      userEmail: users.email,
      userDisplayName: users.displayName,
      membershipId: schoolUnitMemberships.id,
      membershipJoinedAt: schoolUnitMemberships.joinedAt,
    })
    .from(schoolUnitMemberships)
    .innerJoin(schoolUnits, eq(schoolUnitMemberships.schoolUnitId, schoolUnits.id))
    .innerJoin(users, eq(schoolUnitMemberships.userId, users.id))
    .where(
      and(
        eq(schoolUnitMemberships.id, input.schoolUnitMembershipId),
        eq(schoolUnitMemberships.userId, input.userId),
        eq(schoolUnitMemberships.schoolUnitId, input.schoolUnitId),
        eq(users.id, input.userId),
        eq(schoolUnits.id, input.schoolUnitId),
        eq(users.status, 'ACTIVE'),
        eq(schoolUnits.status, 'ACTIVE'),
        eq(schoolUnitMemberships.status, 'ACTIVE'),
        isNull(schoolUnitMemberships.endedAt),
      ),
    )
    .limit(1);

  const contextRow = contextRows[0];

  if (contextRow === undefined) {
    return null;
  }

  const roleRows = await database
    .select({
      roleId: roles.id,
      roleCode: roles.code,
      roleName: roles.name,
    })
    .from(membershipRoleAssignments)
    .innerJoin(roles, eq(membershipRoleAssignments.roleId, roles.id))
    .where(
      and(
        eq(membershipRoleAssignments.schoolUnitMembershipId, input.schoolUnitMembershipId),
        eq(membershipRoleAssignments.status, 'ACTIVE'),
        isNull(membershipRoleAssignments.revokedAt),
        eq(roles.status, 'ACTIVE'),
      ),
    )
    .orderBy(asc(roles.code));

  return {
    schoolUnit: {
      id: contextRow.schoolUnitId,
      code: contextRow.schoolUnitCode,
      name: contextRow.schoolUnitName,
      status: 'ACTIVE',
    },
    user: {
      id: contextRow.userId,
      email: contextRow.userEmail,
      displayName: contextRow.userDisplayName,
      status: 'ACTIVE',
    },
    membership: {
      id: contextRow.membershipId,
      status: 'ACTIVE',
      joinedAt: contextRow.membershipJoinedAt,
    },
    roles: roleRows.map((role) => ({
      id: role.roleId,
      code: role.roleCode,
      name: role.roleName,
      status: 'ACTIVE',
    })),
  };
}
