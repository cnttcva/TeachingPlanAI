import { sql } from 'drizzle-orm';
import { check, index, integer, timestamp, uniqueIndex, uuid, varchar } from 'drizzle-orm/pg-core';

import { schoolUnitMemberships } from '../identity-access/school-unit-membership.js';
import { schoolUnits } from './school-unit.js';
import { organizationSchema } from './schema.js';

export const subjectGroupStatuses = ['ACTIVE', 'ARCHIVED'] as const;

export type SubjectGroupStatus = (typeof subjectGroupStatuses)[number];

export const subjectGroupMembershipStatuses = ['ACTIVE', 'ENDED'] as const;

export type SubjectGroupMembershipStatus = (typeof subjectGroupMembershipStatuses)[number];

export const subjectGroups = organizationSchema.table(
  'subject_groups',
  {
    id: uuid('id').defaultRandom().primaryKey(),

    schoolUnitId: uuid('school_unit_id')
      .notNull()
      .references(() => schoolUnits.id, {
        onDelete: 'restrict',
      }),

    name: varchar('name', {
      length: 240,
    }).notNull(),

    status: varchar('status', {
      length: 32,
      enum: subjectGroupStatuses,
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
    uniqueIndex('subject_groups_school_name_unique').on(table.schoolUnitId, table.name),

    index('subject_groups_school_status_idx').on(table.schoolUnitId, table.status),

    check('subject_groups_name_not_blank', sql`length(trim(${table.name})) > 0`),

    check('subject_groups_status_valid', sql`${table.status} in ('ACTIVE', 'ARCHIVED')`),

    check('subject_groups_revision_positive', sql`${table.revision} >= 1`),
  ],
);

export const subjectGroupMemberships = organizationSchema.table(
  'subject_group_memberships',
  {
    id: uuid('id').defaultRandom().primaryKey(),

    subjectGroupId: uuid('subject_group_id')
      .notNull()
      .references(() => subjectGroups.id, {
        onDelete: 'restrict',
      }),

    schoolUnitMembershipId: uuid('school_unit_membership_id')
      .notNull()
      .references(() => schoolUnitMemberships.id, {
        onDelete: 'restrict',
      }),

    status: varchar('status', {
      length: 32,
      enum: subjectGroupMembershipStatuses,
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
    uniqueIndex('subject_group_memberships_active_unique')
      .on(table.subjectGroupId, table.schoolUnitMembershipId)
      .where(sql`${table.status} = 'ACTIVE'`),

    uniqueIndex('subject_group_memberships_active_membership_unique')
      .on(table.schoolUnitMembershipId)
      .where(sql`${table.status} = 'ACTIVE'`),

    index('subject_group_memberships_membership_idx').on(table.schoolUnitMembershipId),

    index('subject_group_memberships_group_status_idx').on(table.subjectGroupId, table.status),

    check('subject_group_memberships_status_valid', sql`${table.status} in ('ACTIVE', 'ENDED')`),

    check('subject_group_memberships_revision_positive', sql`${table.revision} >= 1`),

    check(
      'subject_group_memberships_date_order_valid',
      sql`${table.endedAt} is null or ${table.endedAt} >= ${table.joinedAt}`,
    ),

    check(
      'subject_group_memberships_end_state_consistent',
      sql`(
        (${table.status} = 'ENDED' and ${table.endedAt} is not null)
        or
        (${table.status} = 'ACTIVE' and ${table.endedAt} is null)
      )`,
    ),
  ],
);

export type SubjectGroupRecord = typeof subjectGroups.$inferSelect;
export type NewSubjectGroupRecord = typeof subjectGroups.$inferInsert;

export type SubjectGroupMembershipRecord = typeof subjectGroupMemberships.$inferSelect;

export type NewSubjectGroupMembershipRecord = typeof subjectGroupMemberships.$inferInsert;
