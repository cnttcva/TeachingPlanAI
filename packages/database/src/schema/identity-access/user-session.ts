import { sql } from 'drizzle-orm';
import { check, index, integer, timestamp, uniqueIndex, uuid, varchar } from 'drizzle-orm/pg-core';

import { identityAccessSchema } from './schema.js';
import { schoolUnitMemberships } from './school-unit-membership.js';

export const userSessionStatuses = ['ACTIVE', 'REVOKED'] as const;

export type UserSessionStatus = (typeof userSessionStatuses)[number];

/**
 * Opaque server-side session của một SchoolUnitMembership.
 *
 * Token gốc không được lưu trong PostgreSQL. Bảng chỉ lưu
 * SHA-256 lowercase hexadecimal của token.
 */
export const userSessions = identityAccessSchema.table(
  'user_sessions',
  {
    id: uuid('id').defaultRandom().primaryKey(),

    schoolUnitMembershipId: uuid('school_unit_membership_id')
      .notNull()
      .references(() => schoolUnitMemberships.id, {
        onDelete: 'restrict',
      }),

    tokenHash: varchar('token_hash', {
      length: 64,
    }).notNull(),

    status: varchar('status', {
      length: 32,
      enum: userSessionStatuses,
    })
      .default('ACTIVE')
      .notNull(),

    createdAt: timestamp('created_at', {
      withTimezone: true,
      mode: 'date',
      precision: 3,
    })
      .defaultNow()
      .notNull(),

    lastSeenAt: timestamp('last_seen_at', {
      withTimezone: true,
      mode: 'date',
      precision: 3,
    })
      .defaultNow()
      .notNull(),

    expiresAt: timestamp('expires_at', {
      withTimezone: true,
      mode: 'date',
      precision: 3,
    }).notNull(),

    revokedAt: timestamp('revoked_at', {
      withTimezone: true,
      mode: 'date',
      precision: 3,
    }),

    revision: integer('revision').default(1).notNull(),

    updatedAt: timestamp('updated_at', {
      withTimezone: true,
      mode: 'date',
      precision: 3,
    })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex('user_sessions_token_hash_unique').on(table.tokenHash),

    index('user_sessions_membership_idx').on(table.schoolUnitMembershipId),

    index('user_sessions_expires_at_idx').on(table.expiresAt),

    index('user_sessions_active_membership_expires_idx')
      .on(table.schoolUnitMembershipId, table.expiresAt)
      .where(sql`${table.status} = 'ACTIVE'`),

    check('user_sessions_token_hash_format_valid', sql`${table.tokenHash} ~ '^[0-9a-f]{64}$'`),

    check('user_sessions_status_valid', sql`${table.status} in ('ACTIVE', 'REVOKED')`),

    check('user_sessions_revision_positive', sql`${table.revision} >= 1`),

    check('user_sessions_expiry_order_valid', sql`${table.expiresAt} > ${table.createdAt}`),

    check('user_sessions_last_seen_order_valid', sql`${table.lastSeenAt} >= ${table.createdAt}`),

    check(
      'user_sessions_revoked_order_valid',
      sql`${table.revokedAt} is null or ${table.revokedAt} >= ${table.createdAt}`,
    ),

    check(
      'user_sessions_revoke_state_consistent',
      sql`(
          (${table.status} = 'REVOKED' and ${table.revokedAt} is not null)
          or
          (${table.status} = 'ACTIVE' and ${table.revokedAt} is null)
        )`,
    ),
  ],
);

export type UserSession = typeof userSessions.$inferSelect;

export type NewUserSession = typeof userSessions.$inferInsert;
