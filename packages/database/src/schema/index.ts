/**
 * Public schema registry của Teaching Plan AI.
 *
 * Các ứng dụng và package khác chỉ sử dụng schema được export
 * chính thức từ vị trí này.
 */

export * from './identity-access/schema.js';
export * from './identity-access/user.js';
export * from './identity-access/user-credential.js';
export * from './identity-access/school-unit-membership.js';
export * from './identity-access/user-session.js';
export * from './identity-access/role.js';
export * from './identity-access/membership-role-assignment.js';
export * from './organization/schema.js';
export * from './organization/school-unit.js';
export * from './planning/schema.js';
export * from './planning/education-plan.js';
export * from './planning/education-plan-digital-competency-assignment.js';
export * from './appendix/schema.js';
export * from './digital-competency/schema.js';
export * from './learning-design/schema.js';
export * from './ai-orchestration/schema.js';
export * from './ai-orchestration/school-unit-ai-provider-configuration.js';
export * from './dts/schema.js';
export * from './review/schema.js';
export * from './review/pedagogical-review.js';
export * from './workflow/schema.js';
export * from './file-template/schema.js';
export * from './notification-job/schema.js';
export * from './audit-operations/schema.js';
export * from './registry.js';
export * from './digital-competency/catalog.js';
export * from './organization/subject-group.js';
export * from './planning/subject-group-plan.js';
