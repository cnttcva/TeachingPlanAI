import { sql } from 'drizzle-orm';
import { check, integer, timestamp, uniqueIndex, uuid, varchar } from 'drizzle-orm/pg-core';

import { organizationSchema } from './schema.js';

/**
 * Trạng thái vòng đời của một đơn vị trường học.
 *
 * SchoolUnit không bị xóa vật lý khi đã có dữ liệu nghiệp vụ.
 */
export const schoolUnitStatuses = ['ACTIVE', 'SUSPENDED', 'ARCHIVED'] as const;

export type SchoolUnitStatus = (typeof schoolUnitStatuses)[number];

/**
 * Tenant root của Teaching Plan AI.
 *
 * Các bảng dữ liệu thuộc trường được tạo ở các bước sau phải tham chiếu
 * SchoolUnit bằng school_unit_id và được bảo vệ bằng tenant context/RLS.
 */
export const schoolUnits = organizationSchema.table(
  'school_units',
  {
    id: uuid('id').defaultRandom().primaryKey(),

    /**
     * Mã nghiệp vụ duy nhất của đơn vị.
     * Không được sử dụng thay cho UUID trong quan hệ khóa ngoại.
     */
    code: varchar('code', {
      length: 64,
    }).notNull(),

    name: varchar('name', {
      length: 255,
    }).notNull(),

    status: varchar('status', {
      length: 32,
      enum: schoolUnitStatuses,
    })
      .default('ACTIVE')
      .notNull(),

    /**
     * Dùng cho optimistic locking ở các bước application/repository sau.
     */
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
    uniqueIndex('school_units_code_unique').on(table.code),

    check('school_units_code_not_blank', sql`length(trim(${table.code})) > 0`),

    check('school_units_name_not_blank', sql`length(trim(${table.name})) > 0`),

    check('school_units_status_valid', sql`${table.status} in ('ACTIVE', 'SUSPENDED', 'ARCHIVED')`),

    check('school_units_revision_positive', sql`${table.revision} >= 1`),
  ],
);

export type SchoolUnit = typeof schoolUnits.$inferSelect;

export type NewSchoolUnit = typeof schoolUnits.$inferInsert;
