import { pgSchema } from 'drizzle-orm/pg-core';

export const notificationJobSchemaName = 'notification_job' as const;

export const notificationJobSchema = pgSchema(notificationJobSchemaName);
