import { and, asc, eq, isNull } from 'drizzle-orm';

import type { Database } from '../../client.js';
import { membershipRoleAssignments } from '../../schema/identity-access/membership-role-assignment.js';
import { roles } from '../../schema/identity-access/role.js';
import { schoolUnitMemberships } from '../../schema/identity-access/school-unit-membership.js';
import { users } from '../../schema/identity-access/user.js';
import { schoolUnits } from '../../schema/organization/school-unit.js';

const DEVELOPMENT_SCHOOL_UNIT_CODE = 'DEV_SCHOOL';
const DEVELOPMENT_USER_EMAIL = 'admin@teaching-plan-ai.local';

export interface DevelopmentCurrentContextReadModel {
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

export async function readDevelopmentCurrentContext(
  database: Database,
): Promise<DevelopmentCurrentContextReadModel | null> {
  const rows = await database
    .select({
      schoolUnitId: schoolUnits.id,
      schoolUnitCode: schoolUnits.code,
      schoolUnitName: schoolUnits.name,
      userId: users.id,
      userEmail: users.email,
      userDisplayName: users.displayName,
      membershipId: schoolUnitMemberships.id,
      membershipJoinedAt: schoolUnitMemberships.joinedAt,
      roleId: roles.id,
      roleCode: roles.code,
      roleName: roles.name,
    })
    .from(schoolUnitMemberships)
    .innerJoin(schoolUnits, eq(schoolUnitMemberships.schoolUnitId, schoolUnits.id))
    .innerJoin(users, eq(schoolUnitMemberships.userId, users.id))
    .innerJoin(
      membershipRoleAssignments,
      eq(membershipRoleAssignments.schoolUnitMembershipId, schoolUnitMemberships.id),
    )
    .innerJoin(roles, eq(membershipRoleAssignments.roleId, roles.id))
    .where(
      and(
        eq(schoolUnits.code, DEVELOPMENT_SCHOOL_UNIT_CODE),
        eq(schoolUnits.status, 'ACTIVE'),
        eq(users.email, DEVELOPMENT_USER_EMAIL),
        eq(users.status, 'ACTIVE'),
        eq(schoolUnitMemberships.status, 'ACTIVE'),
        isNull(schoolUnitMemberships.endedAt),
        eq(membershipRoleAssignments.status, 'ACTIVE'),
        isNull(membershipRoleAssignments.revokedAt),
        eq(roles.status, 'ACTIVE'),
      ),
    )
    .orderBy(asc(roles.code));

  const firstRow = rows[0];

  if (firstRow === undefined) {
    return null;
  }

  return {
    schoolUnit: {
      id: firstRow.schoolUnitId,
      code: firstRow.schoolUnitCode,
      name: firstRow.schoolUnitName,
      status: 'ACTIVE',
    },
    user: {
      id: firstRow.userId,
      email: firstRow.userEmail,
      displayName: firstRow.userDisplayName,
      status: 'ACTIVE',
    },
    membership: {
      id: firstRow.membershipId,
      status: 'ACTIVE',
      joinedAt: firstRow.membershipJoinedAt,
    },
    roles: rows.map((row) => ({
      id: row.roleId,
      code: row.roleCode,
      name: row.roleName,
      status: 'ACTIVE',
    })),
  };
}
