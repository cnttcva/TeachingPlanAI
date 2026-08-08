import { and, eq, sql } from 'drizzle-orm';

import type { Database } from '../../client.js';
import { userSessions } from '../../schema/identity-access/user-session.js';

/**
 * Revoke exactly one ACTIVE session identified by its persisted token hash.
 *
 * The operation is intentionally idempotent:
 * - ACTIVE session => REVOKED exactly once
 * - already REVOKED session => no change
 * - nonexistent token hash => no change
 *
 * The boolean result is an infrastructure-level persistence outcome only.
 * Application and HTTP layers must not expose whether a session existed.
 */
export async function revokeActiveUserSessionByTokenHash(
  database: Database,
  tokenHash: string,
  revokedAt: Date,
): Promise<boolean> {
  const updatedRows = await database
    .update(userSessions)
    .set({
      status: 'REVOKED',
      revokedAt,
      revision: sql`${userSessions.revision} + 1`,
      updatedAt: revokedAt,
    })
    .where(and(eq(userSessions.tokenHash, tokenHash), eq(userSessions.status, 'ACTIVE')))
    .returning({
      id: userSessions.id,
    });

  return updatedRows.length === 1;
}
