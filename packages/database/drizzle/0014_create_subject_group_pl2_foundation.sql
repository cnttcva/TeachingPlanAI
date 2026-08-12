CREATE TABLE "organization"."subject_group_memberships" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"subject_group_id" uuid NOT NULL,
	"school_unit_membership_id" uuid NOT NULL,
	"status" varchar(32) DEFAULT 'ACTIVE' NOT NULL,
	"joined_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	"ended_at" timestamp (3) with time zone,
	"revision" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "subject_group_memberships_status_valid" CHECK ("organization"."subject_group_memberships"."status" in ('ACTIVE', 'ENDED')),
	CONSTRAINT "subject_group_memberships_revision_positive" CHECK ("organization"."subject_group_memberships"."revision" >= 1),
	CONSTRAINT "subject_group_memberships_date_order_valid" CHECK ("organization"."subject_group_memberships"."ended_at" is null or "organization"."subject_group_memberships"."ended_at" >= "organization"."subject_group_memberships"."joined_at"),
	CONSTRAINT "subject_group_memberships_end_state_consistent" CHECK ((
        ("organization"."subject_group_memberships"."status" = 'ENDED' and "organization"."subject_group_memberships"."ended_at" is not null)
        or
        ("organization"."subject_group_memberships"."status" = 'ACTIVE' and "organization"."subject_group_memberships"."ended_at" is null)
      ))
);
--> statement-breakpoint
CREATE TABLE "organization"."subject_groups" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_unit_id" uuid NOT NULL,
	"name" varchar(240) NOT NULL,
	"status" varchar(32) DEFAULT 'ACTIVE' NOT NULL,
	"revision" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "subject_groups_name_not_blank" CHECK (length(trim("organization"."subject_groups"."name")) > 0),
	CONSTRAINT "subject_groups_status_valid" CHECK ("organization"."subject_groups"."status" in ('ACTIVE', 'ARCHIVED')),
	CONSTRAINT "subject_groups_revision_positive" CHECK ("organization"."subject_groups"."revision" >= 1)
);
--> statement-breakpoint
CREATE TABLE "planning"."subject_group_plan_sources" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"subject_group_plan_id" uuid NOT NULL,
	"education_plan_id" uuid NOT NULL,
	"source_revision" integer NOT NULL,
	"source_finalized_at" timestamp (3) with time zone NOT NULL,
	"added_by_membership_id" uuid NOT NULL,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "subject_group_plan_sources_revision_positive" CHECK ("planning"."subject_group_plan_sources"."source_revision" >= 1)
);
--> statement-breakpoint
CREATE TABLE "planning"."subject_group_plans" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_unit_id" uuid NOT NULL,
	"subject_group_id" uuid NOT NULL,
	"owner_membership_id" uuid NOT NULL,
	"academic_year" varchar(9) NOT NULL,
	"status" varchar(32) DEFAULT 'DRAFT' NOT NULL,
	"finalized_at" timestamp (3) with time zone,
	"revision" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "subject_group_plans_academic_year_format_valid" CHECK ("planning"."subject_group_plans"."academic_year" ~ '^[0-9]{4}-[0-9]{4}$'),
	CONSTRAINT "subject_group_plans_status_valid" CHECK ("planning"."subject_group_plans"."status" in ('DRAFT', 'FINALIZED')),
	CONSTRAINT "subject_group_plans_revision_positive" CHECK ("planning"."subject_group_plans"."revision" >= 1),
	CONSTRAINT "subject_group_plans_finalization_state_consistent" CHECK ((
        ("planning"."subject_group_plans"."status" = 'FINALIZED' and "planning"."subject_group_plans"."finalized_at" is not null)
        or
        ("planning"."subject_group_plans"."status" = 'DRAFT' and "planning"."subject_group_plans"."finalized_at" is null)
      ))
);
--> statement-breakpoint
ALTER TABLE "organization"."subject_group_memberships" ADD CONSTRAINT "subject_group_memberships_subject_group_id_subject_groups_id_fk" FOREIGN KEY ("subject_group_id") REFERENCES "organization"."subject_groups"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "organization"."subject_group_memberships" ADD CONSTRAINT "subject_group_memberships_school_unit_membership_id_school_unit_memberships_id_fk" FOREIGN KEY ("school_unit_membership_id") REFERENCES "identity_access"."school_unit_memberships"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "organization"."subject_groups" ADD CONSTRAINT "subject_groups_school_unit_id_school_units_id_fk" FOREIGN KEY ("school_unit_id") REFERENCES "organization"."school_units"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "planning"."subject_group_plan_sources" ADD CONSTRAINT "subject_group_plan_sources_subject_group_plan_id_subject_group_plans_id_fk" FOREIGN KEY ("subject_group_plan_id") REFERENCES "planning"."subject_group_plans"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "planning"."subject_group_plan_sources" ADD CONSTRAINT "subject_group_plan_sources_education_plan_id_education_plans_id_fk" FOREIGN KEY ("education_plan_id") REFERENCES "planning"."education_plans"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "planning"."subject_group_plan_sources" ADD CONSTRAINT "subject_group_plan_sources_added_by_membership_id_school_unit_memberships_id_fk" FOREIGN KEY ("added_by_membership_id") REFERENCES "identity_access"."school_unit_memberships"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "planning"."subject_group_plans" ADD CONSTRAINT "subject_group_plans_school_unit_id_school_units_id_fk" FOREIGN KEY ("school_unit_id") REFERENCES "organization"."school_units"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "planning"."subject_group_plans" ADD CONSTRAINT "subject_group_plans_subject_group_id_subject_groups_id_fk" FOREIGN KEY ("subject_group_id") REFERENCES "organization"."subject_groups"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "planning"."subject_group_plans" ADD CONSTRAINT "subject_group_plans_owner_membership_id_school_unit_memberships_id_fk" FOREIGN KEY ("owner_membership_id") REFERENCES "identity_access"."school_unit_memberships"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "subject_group_memberships_active_unique" ON "organization"."subject_group_memberships" USING btree ("subject_group_id","school_unit_membership_id") WHERE "organization"."subject_group_memberships"."status" = 'ACTIVE';--> statement-breakpoint
CREATE INDEX "subject_group_memberships_membership_idx" ON "organization"."subject_group_memberships" USING btree ("school_unit_membership_id");--> statement-breakpoint
CREATE INDEX "subject_group_memberships_group_status_idx" ON "organization"."subject_group_memberships" USING btree ("subject_group_id","status");--> statement-breakpoint
CREATE UNIQUE INDEX "subject_groups_school_name_unique" ON "organization"."subject_groups" USING btree ("school_unit_id","name");--> statement-breakpoint
CREATE INDEX "subject_groups_school_status_idx" ON "organization"."subject_groups" USING btree ("school_unit_id","status");--> statement-breakpoint
CREATE UNIQUE INDEX "subject_group_plan_sources_plan_education_unique" ON "planning"."subject_group_plan_sources" USING btree ("subject_group_plan_id","education_plan_id");--> statement-breakpoint
CREATE INDEX "subject_group_plan_sources_education_idx" ON "planning"."subject_group_plan_sources" USING btree ("education_plan_id");--> statement-breakpoint
CREATE UNIQUE INDEX "subject_group_plans_group_academic_year_unique" ON "planning"."subject_group_plans" USING btree ("subject_group_id","academic_year");--> statement-breakpoint
CREATE INDEX "subject_group_plans_school_year_idx" ON "planning"."subject_group_plans" USING btree ("school_unit_id","academic_year");--> statement-breakpoint
CREATE INDEX "subject_group_plans_owner_idx" ON "planning"."subject_group_plans" USING btree ("owner_membership_id");