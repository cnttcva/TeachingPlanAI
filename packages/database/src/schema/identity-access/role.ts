import { sql } from 'drizzle-orm';
import { check, integer, timestamp, uniqueIndex, uuid, varchar } from 'drizzle-orm/pg-core';

import { identityAccessSchema } from './schema.js';

/**
 * Trạng thái vòng đời của một vai trò.
 */
export const roleStatuses = ['ACTIVE', 'ARCHIVED'] as const;

export type RoleStatus = (typeof roleStatuses)[number];

/**
 * Danh mục vai trò dùng chung trong hệ thống.
 *
 * Bước này chỉ khai báo cấu trúc danh mục. Các role nghiệp vụ cụ thể
 * sẽ được seed sau khi danh mục vai trò được phê duyệt.
 *
 * Quyền hạn không được lưu trực tiếp tại bảng này.
 */
export const roles = identityAccessSchema.table(
  'roles',
  {
    id: uuid('id').defaultRandom().primaryKey(),

    /**
     * Mã kỹ thuật ổn định, viết hoa theo dạng SNAKE_CASE.
     */
    code: varchar('code', {
      length: 64,
    }).notNull(),

    name: varchar('name', {
      length: 255,
    }).notNull(),

    description: varchar('description', {
      length: 1000,
    }),

    status: varchar('status', {
      length: 32,
      enum: roleStatuses,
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
    uniqueIndex('roles_code_unique').on(table.code),

    check('roles_code_not_blank', sql`length(trim(${table.code})) > 0`),

    check('roles_code_format_valid', sql`${table.code} ~ '^[A-Z][A-Z0-9_]*$'`),

    check('roles_name_not_blank', sql`length(trim(${table.name})) > 0`),

    check('roles_status_valid', sql`${table.status} in ('ACTIVE', 'ARCHIVED')`),

    check('roles_revision_positive', sql`${table.revision} >= 1`),
  ],
);

export type RoleRecord = typeof roles.$inferSelect;

export type NewRoleRecord = typeof roles.$inferInsert;
