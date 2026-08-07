import { eq } from 'drizzle-orm';

import type { Database } from '../../client.js';
import { schoolUnitMemberships } from '../../schema/identity-access/school-unit-membership.js';
import { userSessions } from '../../schema/identity-access/user-session.js';
import { users } from '../../schema/identity-access/user.js';
import { schoolUnits } from '../../schema/organization/school-unit.js';

export interface SessionAuthenticationReadModel {
  readonly sessionId: string;
  readonly sessionStatus: 'ACTIVE' | 'REVOKED';
  readonly revokedAt: Date | null;
  readonly expiresAt: Date;

  readonly userId: string;
  readonly userStatus: 'ACTIVE' | 'SUSPENDED' | 'ARCHIVED';

  readonly schoolUnitMembershipId: string;
  readonly membershipStatus: 'ACTIVE' | 'SUSPENDED' | 'ENDED';
  readonly membershipEndedAt: Date | null;

  readonly schoolUnitId: string;
  readonly schoolUnitStatus: 'ACTIVE' | 'SUSPENDED' | 'ARCHIVED';
}

/**
 * Đọc toàn bộ dữ liệu cần thiết để application layer xác thực một session.
 *
 * Query cố ý không lọc trạng thái session, user, membership hoặc school unit.
 * SessionResolverService phải nhìn thấy các trạng thái này để phân biệt
 * Unauthorized (401) với Forbidden (403) theo ADR Authentication.
 */
export async function readSessionAuthenticationRecordByTokenHash(
  database: Database,
  tokenHash: string,
): Promise<SessionAuthenticationReadModel | null> {
  const rows = await database
    .select({
      sessionId: userSessions.id,
      sessionStatus: userSessions.status,
      revokedAt: userSessions.revokedAt,
      expiresAt: userSessions.expiresAt,

      userId: users.id,
      userStatus: users.status,

      schoolUnitMembershipId: schoolUnitMemberships.id,
      membershipStatus: schoolUnitMemberships.status,
      membershipEndedAt: schoolUnitMemberships.endedAt,

      schoolUnitId: schoolUnits.id,
      schoolUnitStatus: schoolUnits.status,
    })
    .from(userSessions)
    .innerJoin(
      schoolUnitMemberships,
      eq(userSessions.schoolUnitMembershipId, schoolUnitMemberships.id),
    )
    .innerJoin(users, eq(schoolUnitMemberships.userId, users.id))
    .innerJoin(schoolUnits, eq(schoolUnitMemberships.schoolUnitId, schoolUnits.id))
    .where(eq(userSessions.tokenHash, tokenHash))
    .limit(1);

  return rows[0] ?? null;
}
