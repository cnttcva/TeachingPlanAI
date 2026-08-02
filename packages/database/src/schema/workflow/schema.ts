import { pgSchema } from 'drizzle-orm/pg-core';

export const workflowSchemaName = 'workflow' as const;

export const workflowSchema = pgSchema(workflowSchemaName);
