import type { Database } from '../client.js';

export interface DatabaseSeedSecrets {
  readonly developmentAdminPassword: string;
}

export interface DatabaseSeedContext {
  readonly database: Database;
  readonly secrets: DatabaseSeedSecrets;
}

export interface DatabaseSeeder {
  readonly name: string;

  run(context: DatabaseSeedContext): Promise<void>;
}
