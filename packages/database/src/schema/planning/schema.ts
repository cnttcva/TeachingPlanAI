import { pgSchema } from 'drizzle-orm/pg-core';

export const planningSchemaName = 'planning' as const;

export const planningSchema = pgSchema(planningSchemaName);
