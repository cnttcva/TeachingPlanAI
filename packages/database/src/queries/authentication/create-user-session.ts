import type { Database } from '../../client.js';
import { userSessions } from '../../schema/identity-access/user-session.js';

export interface CreateUserSessionInput {
  readonly schoolUnitMembershipId: string;
  readonly tokenHash: string;
  readonly createdAt: Date;
  readonly expiresAt: Date;
}

/**
 * Tạo opaque session server-side.
 *
 * Token gốc không được truyền vào database package. Chỉ SHA-256 lowercase
 * hexadecimal của token được ghi vào PostgreSQL.
 */
export async function createUserSession(
  database: Database,
  input: CreateUserSessionInput,
): Promise<void> {
  await database.insert(userSessions).values({
    schoolUnitMembershipId: input.schoolUnitMembershipId,
    tokenHash: input.tokenHash,
    status: 'ACTIVE',
    createdAt: input.createdAt,
    lastSeenAt: input.createdAt,
    expiresAt: input.expiresAt,
    revokedAt: null,
  });
}
