import { and, eq } from 'drizzle-orm';

import type { Database } from '../../client.js';
import { schoolUnitMemberships } from '../../schema/identity-access/school-unit-membership.js';
import { userCredentials } from '../../schema/identity-access/user-credential.js';
import { users } from '../../schema/identity-access/user.js';
import { schoolUnits } from '../../schema/organization/school-unit.js';

export interface LoginCandidateReadModel {
  readonly userId: string;
  readonly userStatus: 'ACTIVE' | 'SUSPENDED' | 'ARCHIVED';

  readonly passwordHash: string;
  readonly credentialStatus: 'ACTIVE' | 'RESET_REQUIRED' | 'DISABLED';

  readonly schoolUnitId: string;
  readonly schoolUnitStatus: 'ACTIVE' | 'SUSPENDED' | 'ARCHIVED';

  readonly schoolUnitMembershipId: string;
  readonly membershipStatus: 'ACTIVE' | 'SUSPENDED' | 'ENDED';
  readonly membershipEndedAt: Date | null;
}

/**
 * Đọc login candidate theo email đã chuẩn hóa và mã đơn vị.
 *
 * Query cố ý không lọc trạng thái credential, user, membership hoặc school unit.
 * LoginService phải nhìn thấy các trạng thái này để áp dụng đúng semantics
 * Unauthorized (401) và Forbidden (403) của ADR Authentication.
 */
export async function readLoginCandidate(
  database: Database,
  normalizedEmail: string,
  schoolUnitCode: string,
): Promise<LoginCandidateReadModel | null> {
  const rows = await database
    .select({
      userId: users.id,
      userStatus: users.status,

      passwordHash: userCredentials.passwordHash,
      credentialStatus: userCredentials.status,

      schoolUnitId: schoolUnits.id,
      schoolUnitStatus: schoolUnits.status,

      schoolUnitMembershipId: schoolUnitMemberships.id,
      membershipStatus: schoolUnitMemberships.status,
      membershipEndedAt: schoolUnitMemberships.endedAt,
    })
    .from(users)
    .innerJoin(userCredentials, eq(userCredentials.userId, users.id))
    .innerJoin(schoolUnitMemberships, eq(schoolUnitMemberships.userId, users.id))
    .innerJoin(schoolUnits, eq(schoolUnitMemberships.schoolUnitId, schoolUnits.id))
    .where(and(eq(users.email, normalizedEmail), eq(schoolUnits.code, schoolUnitCode)))
    .limit(1);

  return rows[0] ?? null;
}
