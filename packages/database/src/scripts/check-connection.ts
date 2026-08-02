import { config } from 'dotenv';
import { fileURLToPath } from 'node:url';

import { createDatabaseClient } from '../client.js';

interface DatabasePingResult {
  databaseName: string;
  userName: string;
  serverTime: string;
}

const environmentPath = fileURLToPath(new URL('../../../../.env', import.meta.url));

const environmentResult = config({
  path: environmentPath,
});

if (environmentResult.error) {
  throw new Error(
    `Không thể tải biến môi trường từ ${environmentPath}: ${environmentResult.error.message}`,
  );
}

async function main(): Promise<void> {
  const connectionString = process.env['DATABASE_URL'];

  if (typeof connectionString !== 'string' || connectionString.trim().length === 0) {
    throw new Error('Biến môi trường DATABASE_URL chưa được cấu hình.');
  }

  const client = createDatabaseClient({
    connectionString,
    maxConnections: 1,
  });

  try {
    const result = await client.pool.query(`
      SELECT
        current_database() AS "databaseName",
        current_user AS "userName",
        now()::text AS "serverTime"
    `);

    const row = result.rows[0] as DatabasePingResult | undefined;

    if (!row) {
      throw new Error('PostgreSQL không trả về kết quả kiểm tra.');
    }

    console.log('[OK] PostgreSQL connection successful.');
    console.log(`Database: ${row.databaseName}`);
    console.log(`User: ${row.userName}`);
    console.log(`Server time: ${row.serverTime}`);
  } finally {
    await client.close();
  }
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);

  console.error(`[LỖI] PostgreSQL connection failed: ${message}`);

  process.exitCode = 1;
});
