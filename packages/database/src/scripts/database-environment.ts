import { config } from 'dotenv';
import { fileURLToPath } from 'node:url';

const environmentPath = fileURLToPath(new URL('../../../../.env', import.meta.url));

let environmentLoaded = false;

export interface DevelopmentDatabaseTarget {
  readonly hostname: string;
  readonly port: string;
  readonly databaseName: string;
}

export function loadDatabaseConnectionString(): string {
  if (!environmentLoaded) {
    const environmentResult = config({
      path: environmentPath,
      quiet: true,
    });

    if (environmentResult.error) {
      throw new Error(
        `Không thể tải biến môi trường từ ${environmentPath}: ${environmentResult.error.message}`,
      );
    }

    environmentLoaded = true;
  }

  const connectionString = process.env['DATABASE_URL'];

  if (typeof connectionString !== 'string' || connectionString.trim().length === 0) {
    throw new Error('Biến môi trường DATABASE_URL chưa được cấu hình.');
  }

  return connectionString.trim();
}

export function loadDevelopmentAdminPassword(): string {
  void loadDatabaseConnectionString();

  const password = process.env['DEVELOPMENT_ADMIN_PASSWORD'];

  if (typeof password !== 'string' || password.length === 0) {
    throw new Error('DEVELOPMENT_ADMIN_PASSWORD is not configured.');
  }

  return password;
}
export function assertDevelopmentDatabaseTarget(
  connectionString: string,
): DevelopmentDatabaseTarget {
  if (process.env['NODE_ENV']?.trim().toLowerCase() === 'production') {
    throw new Error('Không được thực hiện thao tác quản trị database khi NODE_ENV=production.');
  }

  let databaseUrl: URL;

  try {
    databaseUrl = new URL(connectionString);
  } catch {
    throw new Error('DATABASE_URL không phải URL PostgreSQL hợp lệ.');
  }

  if (databaseUrl.protocol !== 'postgresql:' && databaseUrl.protocol !== 'postgres:') {
    throw new Error(`Database protocol không được phép: ${databaseUrl.protocol}`);
  }

  const hostname = databaseUrl.hostname.toLowerCase();

  const permittedHosts = new Set(['127.0.0.1', 'localhost', '::1']);

  if (!permittedHosts.has(hostname)) {
    throw new Error(`Chỉ được quản trị database Development cục bộ. Host hiện tại: ${hostname}`);
  }

  const databaseName = decodeURIComponent(databaseUrl.pathname.replace(/^\/+/, ''));

  if (databaseName !== 'teaching_plan_ai') {
    throw new Error(`Database không được phép reset hoặc seed: ${databaseName}`);
  }

  return {
    hostname,
    port: databaseUrl.port || '5432',
    databaseName,
  };
}
