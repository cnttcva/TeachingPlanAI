import { createDatabaseClient } from '../client.js';
import { moduleSchemaRegistry } from '../schema/registry.js';
import { databaseSeeders } from '../seeds/index.js';
import {
  assertDevelopmentDatabaseTarget,
  loadDatabaseConnectionString,
  loadDevelopmentAdminPassword,
} from './database-environment.js';

interface PlatformState {
  readonly schemaCount: number;
  readonly migrationCount: number;
}

async function readPlatformState(
  client: ReturnType<typeof createDatabaseClient>,
): Promise<PlatformState> {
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

  const schemaCount = Number(
    (schemaResult.rows[0] as { schemaCount?: unknown } | undefined)?.schemaCount ?? -1,
  );

  const migrationCount = Number(
    (migrationResult.rows[0] as { migrationCount?: unknown } | undefined)?.migrationCount ?? -1,
  );

  return {
    schemaCount,
    migrationCount,
  };
}

async function main(): Promise<void> {
  const connectionString = loadDatabaseConnectionString();

  const target = assertDevelopmentDatabaseTarget(connectionString);
  const developmentAdminPassword = loadDevelopmentAdminPassword();

  const client = createDatabaseClient({
    connectionString,
    maxConnections: 1,
  });

  try {
    const state = await readPlatformState(client);

    if (state.schemaCount !== 13) {
      throw new Error(
        `Database phải có đúng 13 module schema trước khi seed; hiện có ${state.schemaCount}.`,
      );
    }

    if (state.migrationCount < 1) {
      throw new Error('Database chưa có migration nền tảng.');
    }

    console.log(`[OK] Seed target: ${target.databaseName}@${target.hostname}:${target.port}`);

    console.log(
      `[OK] Platform state: ${state.schemaCount} schemas, ${state.migrationCount} migration(s).`,
    );

    if (databaseSeeders.length === 0) {
      console.log('[OK] Chưa có seeder nghiệp vụ; không có dữ liệu nào bị thay đổi.');

      return;
    }

    for (const seeder of databaseSeeders) {
      console.log(`[SEED] ${seeder.name}`);

      await seeder.run({
        database: client.database,
        secrets: {
          developmentAdminPassword,
        },
      });

      console.log(`[OK] ${seeder.name}`);
    }

    console.log(`[OK] Đã chạy ${databaseSeeders.length} seeder.`);
  } finally {
    await client.close();
  }
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);

  console.error(`[LỖI] Database seed failed: ${message}`);

  process.exitCode = 1;
});
