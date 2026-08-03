import { roleSeeder } from './identity-access/role-seeder.js';
import type { DatabaseSeeder } from './types.js';

/**
 * Registry các seeder nghiệp vụ.
 *
 * Seeder được chạy tuần tự theo thứ tự khai báo.
 */
export const databaseSeeders: readonly DatabaseSeeder[] = [roleSeeder];

export type { DatabaseSeeder, DatabaseSeedContext } from './types.js';
