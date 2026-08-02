import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';

import * as schema from './schema/index.js';

export interface CreateDatabaseClientOptions {
  connectionString: string;
  maxConnections?: number;
  idleTimeoutMilliseconds?: number;
  connectionTimeoutMilliseconds?: number;
}

export function createDatabaseClient(options: CreateDatabaseClientOptions) {
  const connectionString = options.connectionString.trim();

  if (!connectionString) {
    throw new Error('PostgreSQL connection string không được để trống.');
  }

  const pool = new Pool({
    connectionString,
    max: options.maxConnections ?? 10,
    idleTimeoutMillis: options.idleTimeoutMilliseconds ?? 30_000,
    connectionTimeoutMillis: options.connectionTimeoutMilliseconds ?? 5_000,
  });

  const database = drizzle({
    client: pool,
    schema,
  });

  return {
    database,
    pool,
    async close(): Promise<void> {
      await pool.end();
    },
  };
}

export type DatabaseClient = ReturnType<typeof createDatabaseClient>;

export type Database = DatabaseClient['database'];
