import { and, eq, inArray, isNull, ne, or, sql } from 'drizzle-orm';

import { roles, type NewRoleRecord } from '../../schema/identity-access/role.js';
import type { DatabaseSeeder } from '../types.js';

/**
 * Danh mục vai trò cấp trường của phiên bản MVP.
 *
 * Vai trò quản trị toàn nền tảng không thuộc danh mục này vì
 * không phụ thuộc vào SchoolUnitMembership.
 */
export const mvpRoleSeeds = [
  {
    code: 'SCHOOL_PRINCIPAL',
    name: 'Hiệu trưởng',
    description: 'Quản lý toàn đơn vị và thực hiện phê duyệt chuyên môn cuối cùng theo thẩm quyền.',
    status: 'ACTIVE',
  },
  {
    code: 'SCHOOL_VICE_PRINCIPAL',
    name: 'Phó Hiệu trưởng',
    description: 'Rà soát và phê duyệt kế hoạch theo lĩnh vực hoặc nhiệm vụ được phân công.',
    status: 'ACTIVE',
  },
  {
    code: 'SUBJECT_GROUP_LEADER',
    name: 'Tổ trưởng chuyên môn',
    description: 'Rà soát kế hoạch giáo dục của giáo viên thuộc tổ chuyên môn.',
    status: 'ACTIVE',
  },
  {
    code: 'TEACHER',
    name: 'Giáo viên',
    description: 'Tạo, chỉnh sửa, gửi và hoàn thiện kế hoạch giáo dục cá nhân.',
    status: 'ACTIVE',
  },
  {
    code: 'SCHOOL_SYSTEM_ADMIN',
    name: 'Quản trị hệ thống nhà trường',
    description:
      'Quản lý tài khoản và cấu hình kỹ thuật của đơn vị; không mặc nhiên có quyền phê duyệt chuyên môn.',
    status: 'ACTIVE',
  },
] as const satisfies readonly NewRoleRecord[];

const mvpRoleCodes = mvpRoleSeeds.map(({ code }) => code);

/**
 * Seeder idempotent:
 *
 * - Tạo role chưa tồn tại.
 * - Đồng bộ metadata của role đã tồn tại.
 * - Chỉ tăng revision khi metadata thực sự thay đổi.
 * - Không xóa hoặc archive role ngoài danh mục MVP.
 */
export const roleSeeder: DatabaseSeeder = {
  name: 'identity_access.roles',

  async run({ database }): Promise<void> {
    await database.transaction(async (transaction) => {
      for (const role of mvpRoleSeeds) {
        await transaction.insert(roles).values(role).onConflictDoNothing({
          target: roles.code,
        });

        await transaction
          .update(roles)
          .set({
            name: role.name,
            description: role.description,
            status: role.status,
            revision: sql`${roles.revision} + 1`,
            updatedAt: sql`now()`,
          })
          .where(
            and(
              eq(roles.code, role.code),
              or(
                ne(roles.name, role.name),
                isNull(roles.description),
                ne(roles.description, role.description),
                ne(roles.status, role.status),
              ),
            ),
          );
      }

      const persistedRoles = await transaction
        .select({
          code: roles.code,
          name: roles.name,
          description: roles.description,
          status: roles.status,
        })
        .from(roles)
        .where(inArray(roles.code, mvpRoleCodes));

      if (persistedRoles.length !== mvpRoleSeeds.length) {
        throw new Error(
          `Seeder phải bảo đảm đủ ${mvpRoleSeeds.length} role MVP; phát hiện ${persistedRoles.length}.`,
        );
      }

      const persistedRolesByCode = new Map(persistedRoles.map((role) => [role.code, role]));

      for (const expectedRole of mvpRoleSeeds) {
        const persistedRole = persistedRolesByCode.get(expectedRole.code);

        if (!persistedRole) {
          throw new Error(`Không tìm thấy role sau khi seed: ${expectedRole.code}.`);
        }

        if (
          persistedRole.name !== expectedRole.name ||
          persistedRole.description !== expectedRole.description ||
          persistedRole.status !== expectedRole.status
        ) {
          throw new Error(`Role ${expectedRole.code} không khớp danh mục MVP đã chốt.`);
        }
      }
    });
  },
};
