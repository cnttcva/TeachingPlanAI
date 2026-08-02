import { pgSchema } from 'drizzle-orm/pg-core';

export const appendixSchemaName = 'appendix' as const;

export const appendixSchema = pgSchema(appendixSchemaName);
