-- Teaching Plan AI
-- Initial PostgreSQL module boundaries.
--
-- This migration creates namespace boundaries only.
-- It does not create tables, roles, policies, or seed data.

CREATE SCHEMA IF NOT EXISTS identity_access;
COMMENT ON SCHEMA identity_access IS
  'Identity and Access module';

CREATE SCHEMA IF NOT EXISTS organization;
COMMENT ON SCHEMA organization IS
  'Organization module';

CREATE SCHEMA IF NOT EXISTS planning;
COMMENT ON SCHEMA planning IS
  'Planning module';

CREATE SCHEMA IF NOT EXISTS appendix;
COMMENT ON SCHEMA appendix IS
  'Appendix module';

CREATE SCHEMA IF NOT EXISTS digital_competency;
COMMENT ON SCHEMA digital_competency IS
  'Digital Competency module';

CREATE SCHEMA IF NOT EXISTS learning_design;
COMMENT ON SCHEMA learning_design IS
  'Learning Design module';

CREATE SCHEMA IF NOT EXISTS ai_orchestration;
COMMENT ON SCHEMA ai_orchestration IS
  'AI Orchestration module';

CREATE SCHEMA IF NOT EXISTS dts;
COMMENT ON SCHEMA dts IS
  'Digital Teaching Suitability module';

CREATE SCHEMA IF NOT EXISTS review;
COMMENT ON SCHEMA review IS
  'Review module';

CREATE SCHEMA IF NOT EXISTS workflow;
COMMENT ON SCHEMA workflow IS
  'Workflow module';

CREATE SCHEMA IF NOT EXISTS file_template;
COMMENT ON SCHEMA file_template IS
  'File and Template module';

CREATE SCHEMA IF NOT EXISTS notification_job;
COMMENT ON SCHEMA notification_job IS
  'Notification and Job module';

CREATE SCHEMA IF NOT EXISTS audit_operations;
COMMENT ON SCHEMA audit_operations IS
  'Audit and Operations module';