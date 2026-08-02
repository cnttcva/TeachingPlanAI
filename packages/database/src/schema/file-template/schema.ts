import { pgSchema } from 'drizzle-orm/pg-core';

export const fileTemplateSchemaName = 'file_template' as const;

export const fileTemplateSchema = pgSchema(fileTemplateSchemaName);
