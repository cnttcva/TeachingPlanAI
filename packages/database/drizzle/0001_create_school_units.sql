CREATE SCHEMA IF NOT EXISTS "ai_orchestration";
--> statement-breakpoint
CREATE SCHEMA IF NOT EXISTS "appendix";
--> statement-breakpoint
CREATE SCHEMA IF NOT EXISTS "audit_operations";
--> statement-breakpoint
CREATE SCHEMA IF NOT EXISTS "digital_competency";
--> statement-breakpoint
CREATE SCHEMA IF NOT EXISTS "dts";
--> statement-breakpoint
CREATE SCHEMA IF NOT EXISTS "file_template";
--> statement-breakpoint
CREATE SCHEMA IF NOT EXISTS "identity_access";
--> statement-breakpoint
CREATE SCHEMA IF NOT EXISTS "organization";
--> statement-breakpoint
CREATE SCHEMA IF NOT EXISTS "planning";
--> statement-breakpoint
CREATE SCHEMA IF NOT EXISTS "learning_design";
--> statement-breakpoint
CREATE SCHEMA IF NOT EXISTS "review";
--> statement-breakpoint
CREATE SCHEMA IF NOT EXISTS "workflow";
--> statement-breakpoint
CREATE SCHEMA IF NOT EXISTS "notification_job";
--> statement-breakpoint
CREATE TABLE "organization"."school_units" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"code" varchar(64) NOT NULL,
	"name" varchar(255) NOT NULL,
	"status" varchar(32) DEFAULT 'ACTIVE' NOT NULL,
	"revision" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "school_units_code_not_blank" CHECK (length(trim("organization"."school_units"."code")) > 0),
	CONSTRAINT "school_units_name_not_blank" CHECK (length(trim("organization"."school_units"."name")) > 0),
	CONSTRAINT "school_units_status_valid" CHECK ("organization"."school_units"."status" in ('ACTIVE', 'SUSPENDED', 'ARCHIVED')),
	CONSTRAINT "school_units_revision_positive" CHECK ("organization"."school_units"."revision" >= 1)
);
--> statement-breakpoint
CREATE UNIQUE INDEX "school_units_code_unique" ON "organization"."school_units" USING btree ("code");