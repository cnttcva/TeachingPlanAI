import { sql } from 'drizzle-orm';
import { check, index, integer, timestamp, uniqueIndex, uuid, varchar } from 'drizzle-orm/pg-core';

import { schoolUnitMemberships } from './school-unit-membership.js';
import { roles } from './role.js';
import { identityAccessSchema } from './schema.js';

/**
 * Trạng thái của một lần gán vai trò.
 */
export const membershipRoleAssignmentStatuses = ['ACTIVE', 'REVOKED'] as const;

export type MembershipRoleAssignmentStatus = (typeof membershipRoleAssignmentStatuses)[number];

/**
 * Gán Role cho một SchoolUnitMembership.
 *
 * Không gắn role trực tiếp vào User vì vai trò chỉ có ý nghĩa
 * trong ngữ cảnh một đơn vị trường học cụ thể.
 *
 * Không cascade delete để bảo toàn lịch sử và tránh xóa dây chuyền.
 */
export const membershipRoleAssignments = identityAccessSchema.table(
  'membership_role_assignments',
  {
    id: uuid('id').defaultRandom().primaryKey(),

    schoolUnitMembershipId: uuid('school_unit_membership_id')
      .notNull()
      .references(() => schoolUnitMemberships.id, {
        onDelete: 'restrict',
      }),

    roleId: uuid('role_id')
      .notNull()
      .references(() => roles.id, {
        onDelete: 'restrict',
      }),

    status: varchar('status', {
      length: 32,
      enum: membershipRoleAssignmentStatuses,
    })
      .default('ACTIVE')
      .notNull(),

    assignedAt: timestamp('assigned_at', {
      withTimezone: true,
      mode: 'date',
      precision: 3,
    })
      .defaultNow()
      .notNull(),

    revokedAt: timestamp('revoked_at', {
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
    /**
     * Chỉ cho phép một assignment ACTIVE đối với cùng
     * Membership và Role.
     *
     * Các assignment REVOKED cũ vẫn có thể được lưu giữ
     * để phục vụ audit.
     */
    uniqueIndex('membership_role_assignments_active_unique')
      .on(table.schoolUnitMembershipId, table.roleId)
      .where(sql`${table.status} = 'ACTIVE'`),

    index('membership_role_assignments_membership_idx').on(table.schoolUnitMembershipId),

    index('membership_role_assignments_role_idx').on(table.roleId),

    check(
      'membership_role_assignments_status_valid',
      sql`${table.status} in ('ACTIVE', 'REVOKED')`,
    ),

    check('membership_role_assignments_revision_positive', sql`${table.revision} >= 1`),

    check(
      'membership_role_assignments_date_order_valid',
      sql`${table.revokedAt} is null or ${table.revokedAt} >= ${table.assignedAt}`,
    ),

    check(
      'membership_role_assignments_revoke_state_consistent',
      sql`(
          (${table.status} = 'REVOKED' and ${table.revokedAt} is not null)
          or
          (${table.status} = 'ACTIVE' and ${table.revokedAt} is null)
        )`,
    ),
  ],
);

export type MembershipRoleAssignment = typeof membershipRoleAssignments.$inferSelect;

export type NewMembershipRoleAssignment = typeof membershipRoleAssignments.$inferInsert;
