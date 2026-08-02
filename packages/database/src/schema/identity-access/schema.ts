import { pgSchema } from 'drizzle-orm/pg-core';

export const identityAccessSchemaName = 'identity_access' as const;

export const identityAccessSchema = pgSchema(identityAccessSchemaName);
