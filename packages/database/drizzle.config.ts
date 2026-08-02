import { config } from 'dotenv';
import { defineConfig } from 'drizzle-kit';
import { fileURLToPath } from 'node:url';

const environmentPath = fileURLToPath(new URL('../../.env', import.meta.url));

const environmentResult = config({
  path: environmentPath,
});

if (environmentResult.error) {
  throw new Error(
    `Không thể tải biến môi trường từ ${environmentPath}: ${environmentResult.error.message}`,
  );
}

const databaseUrl = process.env['DATABASE_URL'];

if (!databaseUrl) {
  throw new Error('Biến môi trường DATABASE_URL chưa được cấu hình.');
}

export default defineConfig({
  dialect: 'postgresql',
  schema: './src/schema/**/*.ts',
  out: './drizzle',
  dbCredentials: {
    url: databaseUrl,
  },
  migrations: {
    table: '__drizzle_migrations',
    schema: 'drizzle',
  },
});
