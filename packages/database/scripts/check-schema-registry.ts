import { moduleSchemaRegistry } from '../src/schema/registry.js';

const expectedSchemaNames = [
  'identity_access',
  'organization',
  'planning',
  'appendix',
  'digital_competency',
  'learning_design',
  'ai_orchestration',
  'dts',
  'review',
  'workflow',
  'file_template',
  'notification_job',
  'audit_operations',
] as const;

const actualSchemaNames = moduleSchemaRegistry.map(({ name }) => name);

if (moduleSchemaRegistry.length !== 13) {
  throw new Error(`Dự kiến 13 module schema nhưng nhận được ${moduleSchemaRegistry.length}.`);
}

const duplicateSchemaNames = actualSchemaNames.filter(
  (name, index) => actualSchemaNames.indexOf(name) !== index,
);

if (duplicateSchemaNames.length > 0) {
  throw new Error(`Schema bị khai báo trùng: ${duplicateSchemaNames.join(', ')}`);
}

const sortedExpectedNames = [...expectedSchemaNames].sort();
const sortedActualNames = [...actualSchemaNames].sort();

if (JSON.stringify(sortedExpectedNames) !== JSON.stringify(sortedActualNames)) {
  throw new Error(
    [
      'Schema registry không khớp thiết kế.',
      `Expected: ${sortedExpectedNames.join(', ')}`,
      `Actual: ${sortedActualNames.join(', ')}`,
    ].join(' '),
  );
}

console.log('[OK] Schema registry có đúng 13 module.');
console.log('[OK] Không có PostgreSQL schema bị trùng.');

for (const registration of moduleSchemaRegistry) {
  console.log(`[OK] ${registration.key} -> ${registration.name}`);
}
