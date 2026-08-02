import { identityAccessSchema, identityAccessSchemaName } from './identity-access/schema.js';
import { organizationSchema, organizationSchemaName } from './organization/schema.js';
import { planningSchema, planningSchemaName } from './planning/schema.js';
import { appendixSchema, appendixSchemaName } from './appendix/schema.js';
import {
  digitalCompetencySchema,
  digitalCompetencySchemaName,
} from './digital-competency/schema.js';
import { learningDesignSchema, learningDesignSchemaName } from './learning-design/schema.js';
import { aiOrchestrationSchema, aiOrchestrationSchemaName } from './ai-orchestration/schema.js';
import { dtsSchema, dtsSchemaName } from './dts/schema.js';
import { reviewSchema, reviewSchemaName } from './review/schema.js';
import { workflowSchema, workflowSchemaName } from './workflow/schema.js';
import { fileTemplateSchema, fileTemplateSchemaName } from './file-template/schema.js';
import { notificationJobSchema, notificationJobSchemaName } from './notification-job/schema.js';
import { auditOperationsSchema, auditOperationsSchemaName } from './audit-operations/schema.js';

/**
 * Registry duy nhất ánh xạ module nghiệp vụ với PostgreSQL schema.
 *
 * Chưa có bảng nghiệp vụ được khai báo tại giai đoạn này.
 */
export const moduleSchemaRegistry = [
  {
    key: 'identityAccess',
    name: identityAccessSchemaName,
    schema: identityAccessSchema,
  },
  {
    key: 'organization',
    name: organizationSchemaName,
    schema: organizationSchema,
  },
  {
    key: 'planning',
    name: planningSchemaName,
    schema: planningSchema,
  },
  {
    key: 'appendix',
    name: appendixSchemaName,
    schema: appendixSchema,
  },
  {
    key: 'digitalCompetency',
    name: digitalCompetencySchemaName,
    schema: digitalCompetencySchema,
  },
  {
    key: 'learningDesign',
    name: learningDesignSchemaName,
    schema: learningDesignSchema,
  },
  {
    key: 'aiOrchestration',
    name: aiOrchestrationSchemaName,
    schema: aiOrchestrationSchema,
  },
  {
    key: 'dts',
    name: dtsSchemaName,
    schema: dtsSchema,
  },
  {
    key: 'review',
    name: reviewSchemaName,
    schema: reviewSchema,
  },
  {
    key: 'workflow',
    name: workflowSchemaName,
    schema: workflowSchema,
  },
  {
    key: 'fileTemplate',
    name: fileTemplateSchemaName,
    schema: fileTemplateSchema,
  },
  {
    key: 'notificationJob',
    name: notificationJobSchemaName,
    schema: notificationJobSchema,
  },
  {
    key: 'auditOperations',
    name: auditOperationsSchemaName,
    schema: auditOperationsSchema,
  },
] as const;

export type ModuleSchemaKey = (typeof moduleSchemaRegistry)[number]['key'];

export type ModuleSchemaName = (typeof moduleSchemaRegistry)[number]['name'];
