import { developmentCurrentContextSeeder } from './development/development-current-context-seeder.js';
import { roleSeeder } from './identity-access/role-seeder.js';
import type { DatabaseSeeder } from './types.js';

/**
 * Registry các seeder nghiệp vụ.
 *
 * Seeder được chạy tuần tự theo thứ tự khai báo.
 */
export const databaseSeeders: readonly DatabaseSeeder[] = [
  roleSeeder,
  developmentCurrentContextSeeder,
];

export type { DatabaseSeeder, DatabaseSeedContext } from './types.js';
