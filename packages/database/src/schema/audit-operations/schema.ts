import { pgSchema } from 'drizzle-orm/pg-core';

export const auditOperationsSchemaName = 'audit_operations' as const;

export const auditOperationsSchema = pgSchema(auditOperationsSchemaName);
