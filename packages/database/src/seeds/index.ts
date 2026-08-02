import type { DatabaseSeeder } from './types.js';

/**
 * Registry các seed nghiệp vụ.
 *
 * Hiện chưa có bảng nghiệp vụ nên registry đang rỗng.
 * Seeder sẽ được bổ sung cùng migration tạo bảng tương ứng.
 */
export const databaseSeeders: readonly DatabaseSeeder[] = [];

export type { DatabaseSeeder, DatabaseSeedContext } from './types.js';
