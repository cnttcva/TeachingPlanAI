import { pgSchema } from 'drizzle-orm/pg-core';

export const digitalCompetencySchemaName = 'digital_competency' as const;

export const digitalCompetencySchema = pgSchema(digitalCompetencySchemaName);
