import configuration from '../drizzle.config.ts';

if (configuration.dialect !== 'postgresql') {
  throw new Error('Dialect không phải PostgreSQL.');
}

if (!configuration.schema) {
  throw new Error('Chưa cấu hình đường dẫn schema.');
}

if (!configuration.out) {
  throw new Error('Chưa cấu hình thư mục migration.');
}

console.log('[OK] Drizzle config hợp lệ.');
console.log(`Dialect: ${configuration.dialect}`);
console.log(`Schema: ${String(configuration.schema)}`);
console.log(`Migration output: ${configuration.out}`);
