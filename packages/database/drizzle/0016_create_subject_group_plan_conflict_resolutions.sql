CREATE TABLE "planning"."subject_group_plan_resolutions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"subject_group_plan_id" uuid NOT NULL,
	"subject_name" varchar(160) NOT NULL,
	"grade_level" integer NOT NULL,
	"selected_education_plan_id" uuid NOT NULL,
	"selected_source_revision" integer NOT NULL,
	"selected_source_finalized_at" timestamp (3) with time zone NOT NULL,
	"resolved_by_membership_id" uuid NOT NULL,
	"resolved_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	"revision" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "subject_group_plan_resolutions_subject_name_not_blank" CHECK (length(trim("planning"."subject_group_plan_resolutions"."subject_name")) > 0),
	CONSTRAINT "subject_group_plan_resolutions_grade_level_valid" CHECK ("planning"."subject_group_plan_resolutions"."grade_level" >= 1 and "planning"."subject_group_plan_resolutions"."grade_level" <= 12),
	CONSTRAINT "subject_group_plan_resolutions_selected_source_revision_positive" CHECK ("planning"."subject_group_plan_resolutions"."selected_source_revision" >= 1),
	CONSTRAINT "subject_group_plan_resolutions_revision_positive" CHECK ("planning"."subject_group_plan_resolutions"."revision" >= 1)
);
--> statement-breakpoint
ALTER TABLE "planning"."subject_group_plan_resolutions" ADD CONSTRAINT "subject_group_plan_resolutions_subject_group_plan_id_subject_group_plans_id_fk" FOREIGN KEY ("subject_group_plan_id") REFERENCES "planning"."subject_group_plans"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "planning"."subject_group_plan_resolutions" ADD CONSTRAINT "subject_group_plan_resolutions_selected_education_plan_id_education_plans_id_fk" FOREIGN KEY ("selected_education_plan_id") REFERENCES "planning"."education_plans"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "planning"."subject_group_plan_resolutions" ADD CONSTRAINT "subject_group_plan_resolutions_resolved_by_membership_id_school_unit_memberships_id_fk" FOREIGN KEY ("resolved_by_membership_id") REFERENCES "identity_access"."school_unit_memberships"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "subject_group_plan_resolutions_plan_subject_grade_unique" ON "planning"."subject_group_plan_resolutions" USING btree ("subject_group_plan_id","subject_name","grade_level");--> statement-breakpoint
CREATE INDEX "subject_group_plan_resolutions_selected_education_idx" ON "planning"."subject_group_plan_resolutions" USING btree ("selected_education_plan_id");--> statement-breakpoint
CREATE INDEX "subject_group_plan_resolutions_resolved_by_idx" ON "planning"."subject_group_plan_resolutions" USING btree ("resolved_by_membership_id");