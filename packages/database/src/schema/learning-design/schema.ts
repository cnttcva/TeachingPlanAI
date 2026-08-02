import { pgSchema } from 'drizzle-orm/pg-core';

export const learningDesignSchemaName = 'learning_design' as const;

export const learningDesignSchema = pgSchema(learningDesignSchemaName);
