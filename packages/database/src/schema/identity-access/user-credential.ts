import { sql } from 'drizzle-orm';
import { check, integer, timestamp, uniqueIndex, uuid, varchar } from 'drizzle-orm/pg-core';

import { identityAccessSchema } from './schema.js';
import { users } from './user.js';

export const passwordAlgorithms = ['SCRYPT'] as const;

export type PasswordAlgorithm = (typeof passwordAlgorithms)[number];

export const userCredentialStatuses = ['ACTIVE', 'RESET_REQUIRED', 'DISABLED'] as const;

export type UserCredentialStatus = (typeof userCredentialStatuses)[number];

/**
 * Credential mật khẩu của một User.
 *
 * Mỗi User có tối đa một credential. Mật khẩu gốc và salt rời
 * không được lưu trong bảng này.
 */
export const userCredentials = identityAccessSchema.table(
  'user_credentials',
  {
    id: uuid('id').defaultRandom().primaryKey(),

    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, {
        onDelete: 'restrict',
      }),

    passwordHash: varchar('password_hash', {
      length: 512,
    }).notNull(),

    passwordAlgorithm: varchar('password_algorithm', {
      length: 32,
      enum: passwordAlgorithms,
    })
      .default('SCRYPT')
      .notNull(),

    status: varchar('status', {
      length: 32,
      enum: userCredentialStatuses,
    })
      .default('ACTIVE')
      .notNull(),

    passwordChangedAt: timestamp('password_changed_at', {
      withTimezone: true,
      mode: 'date',
      precision: 3,
    }).notNull(),

    revision: integer('revision').default(1).notNull(),

    createdAt: timestamp('created_at', {
      withTimezone: true,
      mode: 'date',
      precision: 3,
    })
      .defaultNow()
      .notNull(),

    updatedAt: timestamp('updated_at', {
      withTimezone: true,
      mode: 'date',
      precision: 3,
    })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex('user_credentials_user_unique').on(table.userId),

    check('user_credentials_password_hash_not_blank', sql`length(trim(${table.passwordHash})) > 0`),

    check('user_credentials_password_algorithm_valid', sql`${table.passwordAlgorithm} = 'SCRYPT'`),

    check(
      'user_credentials_status_valid',
      sql`${table.status} in ('ACTIVE', 'RESET_REQUIRED', 'DISABLED')`,
    ),

    check('user_credentials_revision_positive', sql`${table.revision} >= 1`),
  ],
);

export type UserCredential = typeof userCredentials.$inferSelect;

export type NewUserCredential = typeof userCredentials.$inferInsert;
