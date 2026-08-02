import { access } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

import { migrate } from 'drizzle-orm/node-postgres/migrator';

import { createDatabaseClient, type DatabaseClient } from '../client.js';
import { moduleSchemaRegistry } from '../schema/registry.js';
import {
  assertDevelopmentDatabaseTarget,
  loadDatabaseConnectionString,
} from './database-environment.js';

const resetConfirmation = 'RESET_DEVELOPMENT_DATABASE';

const migrationsFolder = fileURLToPath(new URL('../../drizzle', import.meta.url));

interface PlatformState {
  readonly schemaCount: number;
  readonly migrationCount: number;
}

async function readPlatformState(client: DatabaseClient): Promise<PlatformState> {
  const schemaNames = moduleSchemaRegistry.map(({ name }) => name);

  const schemaResult = await client.pool.query(
    `
      SELECT count(*)::int AS "schemaCount"
      FROM pg_namespace
      WHERE nspname = ANY($1::text[])
    `,
    [schemaNames],
  );

  const migrationResult = await client.pool.query(`
    SELECT count(*)::int AS "migrationCount"
    FROM drizzle.__drizzle_migrations
  `);

  return {
    schemaCount: Number(
      (schemaResult.rows[0] as { schemaCount?: unknown } | undefined)?.schemaCount ?? -1,
    ),
    migrationCount: Number(
      (migrationResult.rows[0] as { migrationCount?: unknown } | undefined)?.migrationCount ?? -1,
    ),
  };
}

function readConfirmationArgument(): string | undefined {
  const argument = process.argv.find((value) => value.startsWith('--confirm='));

  return argument?.slice('--confirm='.length);
}

async function resetDatabase(client: DatabaseClient): Promise<void> {
  await client.pool.query('BEGIN');

  try {
    for (const registration of moduleSchemaRegistry) {
      await client.pool.query(`DROP SCHEMA IF EXISTS "${registration.name}" CASCADE`);
    }

    await client.pool.query('DROP SCHEMA IF EXISTS "drizzle" CASCADE');

    await client.pool.query('COMMIT');
  } catch (error: unknown) {
    await client.pool.query('ROLLBACK');

    throw error;
  }

  await migrate(client.database, {
    migrationsFolder,
    migrationsSchema: 'drizzle',
    migrationsTable: '__drizzle_migrations',
  });
}

async function main(): Promise<void> {
  const dryRun = process.argv.includes('--dry-run');

  const connectionString = loadDatabaseConnectionString();

  const target = assertDevelopmentDatabaseTarget(connectionString);

  await access(migrationsFolder);

  const client = createDatabaseClient({
    connectionString,
    maxConnections: 1,
  });

  try {
    const beforeState = await readPlatformState(client);

    console.log(`[OK] Reset target: ${target.databaseName}@${target.hostname}:${target.port}`);

    console.log(
      `[OK] Current state: ${beforeState.schemaCount} schemas, ${beforeState.migrationCount} migration(s).`,
    );

    console.log(`[OK] Migration folder: ${migrationsFolder}`);

    if (dryRun) {
      console.log('[OK] Dry-run hoàn thành; database không bị thay đổi.');

      return;
    }

    const confirmation = readConfirmationArgument();

    if (confirmation !== resetConfirmation) {
      throw new Error(
        [
          'Thiếu mã xác nhận reset.',
          'Cú pháp bắt buộc:',
          'pnpm run db:reset --',
          `--confirm=${resetConfirmation}`,
        ].join(' '),
      );
    }

    if (beforeState.schemaCount !== 13 || beforeState.migrationCount < 1) {
      throw new Error('Database không ở trạng thái nền tảng hợp lệ để reset.');
    }

    await resetDatabase(client);

    const afterState = await readPlatformState(client);

    if (afterState.schemaCount !== 13 || afterState.migrationCount !== 1) {
      throw new Error(
        [
          'Reset hoàn tất nhưng trạng thái sau migration không hợp lệ.',
          `Schemas: ${afterState.schemaCount}.`,
          `Migrations: ${afterState.migrationCount}.`,
        ].join(' '),
      );
    }

    console.log('[OK] Database Development đã được reset thành công.');

    console.log(
      `[OK] Final state: ${afterState.schemaCount} schemas, ${afterState.migrationCount} migration.`,
    );
  } finally {
    await client.close();
  }
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);

  console.error(`[LỖI] Database reset failed: ${message}`);

  process.exitCode = 1;
});
