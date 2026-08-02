import { pgSchema } from 'drizzle-orm/pg-core';

export const dtsSchemaName = 'dts' as const;

export const dtsSchema = pgSchema(dtsSchemaName);
