import { sql } from 'drizzle-orm';
import { check, integer, timestamp, uniqueIndex, uuid, varchar } from 'drizzle-orm/pg-core';

import { identityAccessSchema } from './schema.js';

/**
 * Trạng thái vòng đời của người dùng.
 *
 * Việc xác thực và thông tin nhà cung cấp đăng nhập
 * sẽ được khai báo ở module riêng.
 */
export const userStatuses = ['ACTIVE', 'SUSPENDED', 'ARCHIVED'] as const;

export type UserStatus = (typeof userStatuses)[number];

/**
 * Danh tính người dùng dùng chung toàn hệ thống.
 *
 * User không trực tiếp thuộc một trường. Quan hệ với đơn vị
 * được quản lý bởi school_unit_memberships.
 */
export const users = identityAccessSchema.table(
  'users',
  {
    id: uuid('id').defaultRandom().primaryKey(),

    /**
     * Email chuẩn hóa của người dùng.
     *
     * Application layer phải trim và chuyển về chữ thường
     * trước khi ghi dữ liệu.
     */
    email: varchar('email', {
      length: 320,
    }).notNull(),

    displayName: varchar('display_name', {
      length: 255,
    }).notNull(),

    status: varchar('status', {
      length: 32,
      enum: userStatuses,
    })
      .default('ACTIVE')
      .notNull(),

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
    uniqueIndex('users_email_unique').on(table.email),

    check('users_email_not_blank', sql`length(trim(${table.email})) > 0`),

    check('users_display_name_not_blank', sql`length(trim(${table.displayName})) > 0`),

    check('users_status_valid', sql`${table.status} in ('ACTIVE', 'SUSPENDED', 'ARCHIVED')`),

    check('users_revision_positive', sql`${table.revision} >= 1`),
  ],
);

export type UserRecord = typeof users.$inferSelect;

export type NewUserRecord = typeof users.$inferInsert;
