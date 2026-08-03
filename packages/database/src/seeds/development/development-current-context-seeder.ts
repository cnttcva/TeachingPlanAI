import { and, eq, isNotNull, ne, or, sql } from 'drizzle-orm';

import { membershipRoleAssignments } from '../../schema/identity-access/membership-role-assignment.js';
import { roles } from '../../schema/identity-access/role.js';
import { schoolUnitMemberships } from '../../schema/identity-access/school-unit-membership.js';
import { users } from '../../schema/identity-access/user.js';
import { schoolUnits } from '../../schema/organization/school-unit.js';
import type { DatabaseSeeder } from '../types.js';

export const developmentCurrentContextSeed = {
  schoolUnit: {
    code: 'DEV_SCHOOL',
    name: 'Tr\u01B0\u1EDDng h\u1ECDc Development',
    status: 'ACTIVE',
  },
  user: {
    email: 'admin@teaching-plan-ai.local',
    displayName: 'Qu\u1EA3n tr\u1ECB vi\u00EAn Development',
    status: 'ACTIVE',
  },
  roleCode: 'SCHOOL_SYSTEM_ADMIN',
} as const;

/**
 * Tạo ngữ cảnh người dùng hiện tại dành riêng cho PostgreSQL Development.
 *
 * Seeder này:
 *
 * - Không tạo mật khẩu, credential hoặc cơ chế đăng nhập.
 * - Không cấp quyền phê duyệt chuyên môn.
 * - Không xóa dữ liệu hoặc lịch sử assignment đã bị thu hồi.
 * - Chỉ tăng revision khi metadata hoặc trạng thái thật sự thay đổi.
 *
 * Seed runner phải xác nhận database đích là Development trước khi
 * gọi seeder này.
 */
export const developmentCurrentContextSeeder: DatabaseSeeder = {
  name: 'development.current_context',

  async run({ database }): Promise<void> {
    await database.transaction(async (transaction) => {
      const expectedSchoolUnit = developmentCurrentContextSeed.schoolUnit;

      await transaction
        .insert(schoolUnits)
        .values(expectedSchoolUnit)
        .onConflictDoNothing({
          target: schoolUnits.code,
        });

      await transaction
        .update(schoolUnits)
        .set({
          name: expectedSchoolUnit.name,
          status: expectedSchoolUnit.status,
          revision: sql`${schoolUnits.revision} + 1`,
          updatedAt: sql`now()`,
        })
        .where(
          and(
            eq(schoolUnits.code, expectedSchoolUnit.code),
            or(
              ne(schoolUnits.name, expectedSchoolUnit.name),
              ne(schoolUnits.status, expectedSchoolUnit.status),
            ),
          ),
        );

      const [schoolUnit] = await transaction
        .select({
          id: schoolUnits.id,
          code: schoolUnits.code,
          name: schoolUnits.name,
          status: schoolUnits.status,
        })
        .from(schoolUnits)
        .where(eq(schoolUnits.code, expectedSchoolUnit.code))
        .limit(1);

      if (!schoolUnit) {
        throw new Error(
          `Không tìm thấy SchoolUnit Development sau khi seed: ${expectedSchoolUnit.code}.`,
        );
      }

      if (
        schoolUnit.name !== expectedSchoolUnit.name ||
        schoolUnit.status !== expectedSchoolUnit.status
      ) {
        throw new Error('SchoolUnit Development không khớp metadata đã chốt.');
      }

      const expectedUser = developmentCurrentContextSeed.user;

      await transaction
        .insert(users)
        .values(expectedUser)
        .onConflictDoNothing({
          target: users.email,
        });

      await transaction
        .update(users)
        .set({
          displayName: expectedUser.displayName,
          status: expectedUser.status,
          revision: sql`${users.revision} + 1`,
          updatedAt: sql`now()`,
        })
        .where(
          and(
            eq(users.email, expectedUser.email),
            or(
              ne(users.displayName, expectedUser.displayName),
              ne(users.status, expectedUser.status),
            ),
          ),
        );

      const [user] = await transaction
        .select({
          id: users.id,
          email: users.email,
          displayName: users.displayName,
          status: users.status,
        })
        .from(users)
        .where(eq(users.email, expectedUser.email))
        .limit(1);

      if (!user) {
        throw new Error(
          `Không tìm thấy User Development sau khi seed: ${expectedUser.email}.`,
        );
      }

      if (
        user.displayName !== expectedUser.displayName ||
        user.status !== expectedUser.status
      ) {
        throw new Error('User Development không khớp metadata đã chốt.');
      }

      await transaction
        .insert(schoolUnitMemberships)
        .values({
          schoolUnitId: schoolUnit.id,
          userId: user.id,
          status: 'ACTIVE',
        })
        .onConflictDoNothing({
          target: [
            schoolUnitMemberships.schoolUnitId,
            schoolUnitMemberships.userId,
          ],
        });

      await transaction
        .update(schoolUnitMemberships)
        .set({
          status: 'ACTIVE',
          endedAt: null,
          revision: sql`${schoolUnitMemberships.revision} + 1`,
          updatedAt: sql`now()`,
        })
        .where(
          and(
            eq(schoolUnitMemberships.schoolUnitId, schoolUnit.id),
            eq(schoolUnitMemberships.userId, user.id),
            or(
              ne(schoolUnitMemberships.status, 'ACTIVE'),
              isNotNull(schoolUnitMemberships.endedAt),
            ),
          ),
        );

      const [membership] = await transaction
        .select({
          id: schoolUnitMemberships.id,
          status: schoolUnitMemberships.status,
          endedAt: schoolUnitMemberships.endedAt,
        })
        .from(schoolUnitMemberships)
        .where(
          and(
            eq(schoolUnitMemberships.schoolUnitId, schoolUnit.id),
            eq(schoolUnitMemberships.userId, user.id),
          ),
        )
        .limit(1);

      if (!membership) {
        throw new Error(
          'Không tìm thấy SchoolUnitMembership Development sau khi seed.',
        );
      }

      if (membership.status !== 'ACTIVE' || membership.endedAt !== null) {
        throw new Error(
          'SchoolUnitMembership Development không ở trạng thái ACTIVE hợp lệ.',
        );
      }

      const [systemAdminRole] = await transaction
        .select({
          id: roles.id,
          code: roles.code,
          status: roles.status,
        })
        .from(roles)
        .where(eq(roles.code, developmentCurrentContextSeed.roleCode))
        .limit(1);

      if (!systemAdminRole) {
        throw new Error(
          `Không tìm thấy role bắt buộc: ${developmentCurrentContextSeed.roleCode}.`,
        );
      }

      if (systemAdminRole.status !== 'ACTIVE') {
        throw new Error(
          `Role ${developmentCurrentContextSeed.roleCode} không ở trạng thái ACTIVE.`,
        );
      }

      await transaction
        .insert(membershipRoleAssignments)
        .values({
          schoolUnitMembershipId: membership.id,
          roleId: systemAdminRole.id,
          status: 'ACTIVE',
        })
        .onConflictDoNothing();

      const activeAssignments = await transaction
        .select({
          id: membershipRoleAssignments.id,
          status: membershipRoleAssignments.status,
          revokedAt: membershipRoleAssignments.revokedAt,
        })
        .from(membershipRoleAssignments)
        .where(
          and(
            eq(
              membershipRoleAssignments.schoolUnitMembershipId,
              membership.id,
            ),
            eq(membershipRoleAssignments.roleId, systemAdminRole.id),
            eq(membershipRoleAssignments.status, 'ACTIVE'),
          ),
        );

      if (activeAssignments.length !== 1) {
        throw new Error(
          `Development Membership phải có đúng một assignment ACTIVE cho ${developmentCurrentContextSeed.roleCode}; phát hiện ${activeAssignments.length}.`,
        );
      }

      const [activeAssignment] = activeAssignments;

      if (!activeAssignment || activeAssignment.revokedAt !== null) {
        throw new Error(
          'Development Role Assignment ACTIVE có revokedAt không hợp lệ.',
        );
      }
    });
  },
};
