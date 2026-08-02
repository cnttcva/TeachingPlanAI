import { pgSchema } from 'drizzle-orm/pg-core';

export const reviewSchemaName = 'review' as const;

export const reviewSchema = pgSchema(reviewSchemaName);
