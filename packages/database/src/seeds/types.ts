import type { Database } from '../client.js';

export interface DatabaseSeedContext {
  readonly database: Database;
}

export interface DatabaseSeeder {
  readonly name: string;

  run(context: DatabaseSeedContext): Promise<void>;
}
