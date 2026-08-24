/**
 * Public API của package contracts.
 *
 * Chỉ các hợp đồng dữ liệu được export từ file này mới được phép
 * sử dụng bởi Web, API, Worker và các package khác.
 */

export * from './current-context.js';
export * from './school-administration.js';
export * from './school-ai-configuration.js';
export * from './education-plan.js';

export * from './education-plan-digital-competency.js';
export * from './education-plan-digital-competency-assignment.js';
export * from './education-plan-pedagogical-suggestion.js';
export * from './education-plan-pedagogical-review.js';
export * from './education-plan-ai-education.js';
export * from './education-plan-structured-content.js';
export * from './subject-group-plan.js';
export * from './subject-group-plan-aggregation.js';
