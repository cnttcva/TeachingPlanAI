import { sql } from 'drizzle-orm';
import { check, index, integer, timestamp, uniqueIndex, uuid, varchar } from 'drizzle-orm/pg-core';

import { schoolUnits } from '../organization/school-unit.js';
import { identityAccessSchema } from './schema.js';
import { users } from './user.js';

/**
 * Trạng thái quan hệ thành viên giữa người dùng và đơn vị.
 */
export const schoolUnitMembershipStatuses = ['ACTIVE', 'SUSPENDED', 'ENDED'] as const;

export type SchoolUnitMembershipStatus = (typeof schoolUnitMembershipStatuses)[number];

/**
 * Quan hệ nhiều-nhiều giữa User và SchoolUnit.
 *
 * Một người dùng có thể tham gia nhiều trường; một trường có
 * nhiều người dùng. Vai trò và quyền hạn được khai báo riêng.
 */
export const schoolUnitMemberships = identityAccessSchema.table(
  'school_unit_memberships',
  {
    id: uuid('id').defaultRandom().primaryKey(),

    schoolUnitId: uuid('school_unit_id')
      .notNull()
      .references(() => schoolUnits.id, {
        onDelete: 'restrict',
      }),

    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, {
        onDelete: 'restrict',
      }),

    status: varchar('status', {
      length: 32,
      enum: schoolUnitMembershipStatuses,
    })
      .default('ACTIVE')
      .notNull(),

    joinedAt: timestamp('joined_at', {
      withTimezone: true,
      mode: 'date',
      precision: 3,
    })
      .defaultNow()
      .notNull(),

    endedAt: timestamp('ended_at', {
      withTimezone: true,
      mode: 'date',
      precision: 3,
    }),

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
    uniqueIndex('school_unit_memberships_school_user_unique').on(table.schoolUnitId, table.userId),

    index('school_unit_memberships_user_idx').on(table.userId),

    check(
      'school_unit_memberships_status_valid',
      sql`${table.status} in ('ACTIVE', 'SUSPENDED', 'ENDED')`,
    ),

    check('school_unit_memberships_revision_positive', sql`${table.revision} >= 1`),

    check(
      'school_unit_memberships_date_order_valid',
      sql`${table.endedAt} is null or ${table.endedAt} >= ${table.joinedAt}`,
    ),

    check(
      'school_unit_memberships_end_state_consistent',
      sql`(
          (${table.status} = 'ENDED' and ${table.endedAt} is not null)
          or
          (${table.status} <> 'ENDED' and ${table.endedAt} is null)
        )`,
    ),
  ],
);

export type SchoolUnitMembership = typeof schoolUnitMemberships.$inferSelect;

export type NewSchoolUnitMembership = typeof schoolUnitMemberships.$inferInsert;
