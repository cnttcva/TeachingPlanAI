import { pgSchema } from 'drizzle-orm/pg-core';

export const organizationSchemaName = 'organization' as const;

export const organizationSchema = pgSchema(organizationSchemaName);
