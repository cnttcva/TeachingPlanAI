import { and, eq, inArray, isNull, sql } from 'drizzle-orm';

import type { Database } from '../../client.js';
import { schoolUnitMemberships } from '../../schema/identity-access/school-unit-membership.js';
import { userCredentials } from '../../schema/identity-access/user-credential.js';
import { userSessions } from '../../schema/identity-access/user-session.js';

export interface UserPasswordCredentialReadModel {
  readonly passwordHash: string;
  readonly passwordAlgorithm: 'SCRYPT';
  readonly status: 'ACTIVE' | 'RESET_REQUIRED' | 'DISABLED';
  readonly revision: number;
}

export async function readUserPasswordCredential(
  database: Database,
  userId: string,
): Promise<UserPasswordCredentialReadModel | null> {
  const rows = await database
    .select({
      passwordHash: userCredentials.passwordHash,
      passwordAlgorithm: userCredentials.passwordAlgorithm,
      status: userCredentials.status,
      revision: userCredentials.revision,
    })
    .from(userCredentials)
    .where(eq(userCredentials.userId, userId))
    .limit(1);

  return rows[0] ?? null;
}

export interface ChangeUserPasswordInput {
  readonly userId: string;
  readonly expectedCredentialRevision: number;
  readonly passwordHash: string;
  readonly changedAt: Date;
}

export type ChangeUserPasswordResult =
  | { readonly status: 'UPDATED' }
  | { readonly status: 'NOT_FOUND' }
  | { readonly status: 'STALE' };

export async function changeUserPasswordAndRevokeSessions(
  database: Database,
  input: ChangeUserPasswordInput,
): Promise<ChangeUserPasswordResult> {
  return await database.transaction(async (transaction) => {
    const credentialRows = await transaction
      .select({
        id: userCredentials.id,
        revision: userCredentials.revision,
        status: userCredentials.status,
        passwordAlgorithm: userCredentials.passwordAlgorithm,
      })
      .from(userCredentials)
      .where(eq(userCredentials.userId, input.userId))
      .limit(1);

    const credential = credentialRows[0];

    if (credential === undefined) {
      return { status: 'NOT_FOUND' } as const;
    }

    if (
      credential.revision !== input.expectedCredentialRevision ||
      credential.status !== 'ACTIVE' ||
      credential.passwordAlgorithm !== 'SCRYPT'
    ) {
      return { status: 'STALE' } as const;
    }

    const updatedCredentials = await transaction
      .update(userCredentials)
      .set({
        passwordHash: input.passwordHash,
        passwordAlgorithm: 'SCRYPT',
        status: 'ACTIVE',
        passwordChangedAt: input.changedAt,
        revision: sql`${userCredentials.revision} + 1`,
        updatedAt: input.changedAt,
      })
      .where(
        and(
          eq(userCredentials.id, credential.id),
          eq(userCredentials.revision, input.expectedCredentialRevision),
          eq(userCredentials.status, 'ACTIVE'),
        ),
      )
      .returning({ id: userCredentials.id });

    if (updatedCredentials.length !== 1) {
      return { status: 'STALE' } as const;
    }

    const membershipRows = await transaction
      .select({ id: schoolUnitMemberships.id })
      .from(schoolUnitMemberships)
      .where(eq(schoolUnitMemberships.userId, input.userId));

    const membershipIds = membershipRows.map((row) => row.id);

    if (membershipIds.length > 0) {
      await transaction
        .update(userSessions)
        .set({
          status: 'REVOKED',
          revokedAt: input.changedAt,
          revision: sql`${userSessions.revision} + 1`,
          updatedAt: input.changedAt,
        })
        .where(
          and(
            inArray(userSessions.schoolUnitMembershipId, membershipIds),
            eq(userSessions.status, 'ACTIVE'),
            isNull(userSessions.revokedAt),
          ),
        );
    }

    return { status: 'UPDATED' } as const;
  });
}
