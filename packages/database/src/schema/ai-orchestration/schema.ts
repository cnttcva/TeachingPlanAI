import { pgSchema } from 'drizzle-orm/pg-core';

export const aiOrchestrationSchemaName = 'ai_orchestration' as const;

export const aiOrchestrationSchema = pgSchema(aiOrchestrationSchemaName);
