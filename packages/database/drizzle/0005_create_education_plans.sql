CREATE TABLE "planning"."education_plans" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_unit_id" uuid NOT NULL,
	"owner_membership_id" uuid NOT NULL,
	"title" varchar(240) NOT NULL,
	"academic_year" varchar(9) NOT NULL,
	"subject_name" varchar(160) NOT NULL,
	"grade_level" integer NOT NULL,
	"status" varchar(32) DEFAULT 'DRAFT' NOT NULL,
	"finalized_at" timestamp (3) with time zone,
	"revision" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "education_plans_title_not_blank" CHECK (length(trim("planning"."education_plans"."title")) > 0),
	CONSTRAINT "education_plans_subject_name_not_blank" CHECK (length(trim("planning"."education_plans"."subject_name")) > 0),
	CONSTRAINT "education_plans_academic_year_format_valid" CHECK ("planning"."education_plans"."academic_year" ~ '^[0-9]{4}-[0-9]{4}$'),
	CONSTRAINT "education_plans_grade_level_valid" CHECK ("planning"."education_plans"."grade_level" >= 1 and "planning"."education_plans"."grade_level" <= 12),
	CONSTRAINT "education_plans_status_valid" CHECK ("planning"."education_plans"."status" in ('DRAFT', 'FINALIZED')),
	CONSTRAINT "education_plans_revision_positive" CHECK ("planning"."education_plans"."revision" >= 1),
	CONSTRAINT "education_plans_finalization_state_consistent" CHECK ((
          ("planning"."education_plans"."status" = 'FINALIZED' and "planning"."education_plans"."finalized_at" is not null)
          or
          ("planning"."education_plans"."status" = 'DRAFT' and "planning"."education_plans"."finalized_at" is null)
        ))
);
--> statement-breakpoint
ALTER TABLE "planning"."education_plans" ADD CONSTRAINT "education_plans_school_unit_id_school_units_id_fk" FOREIGN KEY ("school_unit_id") REFERENCES "organization"."school_units"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "planning"."education_plans" ADD CONSTRAINT "education_plans_owner_membership_id_school_unit_memberships_id_fk" FOREIGN KEY ("owner_membership_id") REFERENCES "identity_access"."school_unit_memberships"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "education_plans_school_unit_idx" ON "planning"."education_plans" USING btree ("school_unit_id");--> statement-breakpoint
CREATE INDEX "education_plans_owner_membership_idx" ON "planning"."education_plans" USING btree ("owner_membership_id");--> statement-breakpoint
CREATE INDEX "education_plans_owner_academic_year_idx" ON "planning"."education_plans" USING btree ("owner_membership_id","academic_year");