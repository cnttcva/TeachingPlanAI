CREATE SCHEMA IF NOT EXISTS "review";

CREATE TABLE "review"."education_plan_pedagogical_review_runs" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "education_plan_id" uuid NOT NULL,
  "school_unit_id" uuid NOT NULL,
  "owner_membership_id" uuid NOT NULL,
  "plan_revision" integer NOT NULL,
  "result_status" varchar(32) NOT NULL,
  "framework_version" varchar(32) NOT NULL,
  "grade_band" varchar(8) NOT NULL,
  "proficiency_level" varchar(8) NOT NULL,
  "mapping_rules" jsonb NOT NULL,
  "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "pedagogical_review_runs_plan_revision_positive" CHECK ("plan_revision" >= 1),
  CONSTRAINT "pedagogical_review_runs_result_status_valid"
    CHECK ("result_status" in ('SUGGESTIONS_GENERATED', 'INSUFFICIENT_BASIS')),
  CONSTRAINT "pedagogical_review_runs_grade_band_valid" CHECK ("grade_band" in ('6-7', '8-9')),
  CONSTRAINT "pedagogical_review_runs_proficiency_level_valid"
    CHECK ("proficiency_level" in ('TC1', 'TC2'))
);

CREATE TABLE "review"."education_plan_pedagogical_suggestion_reviews" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "review_run_id" uuid NOT NULL,
  "education_plan_id" uuid NOT NULL,
  "candidate" jsonb NOT NULL,
  "integration_suggestion" text NOT NULL,
  "learning_activity" text NOT NULL,
  "student_digital_action" text NOT NULL,
  "product_evidence" text NOT NULL,
  "assessment_suggestion" text NOT NULL,
  "rationale" text NOT NULL,
  "decision" varchar(16) DEFAULT 'PENDING' NOT NULL,
  "revision" integer DEFAULT 1 NOT NULL,
  "decided_at" timestamp(3) with time zone,
  "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "pedagogical_suggestion_reviews_revision_positive" CHECK ("revision" >= 1),
  CONSTRAINT "pedagogical_suggestion_reviews_decision_valid"
    CHECK ("decision" in ('PENDING', 'ACCEPTED', 'REJECTED')),
  CONSTRAINT "pedagogical_suggestion_reviews_decision_state_consistent"
    CHECK (
      ("decision" = 'PENDING' and "decided_at" is null)
      or
      ("decision" in ('ACCEPTED', 'REJECTED') and "decided_at" is not null)
    )
);

ALTER TABLE "review"."education_plan_pedagogical_review_runs"
  ADD CONSTRAINT "pedagogical_review_runs_plan_fk"
  FOREIGN KEY ("education_plan_id")
  REFERENCES "planning"."education_plans"("id")
  ON DELETE cascade;

ALTER TABLE "review"."education_plan_pedagogical_review_runs"
  ADD CONSTRAINT "pedagogical_review_runs_school_fk"
  FOREIGN KEY ("school_unit_id")
  REFERENCES "organization"."school_units"("id")
  ON DELETE restrict;

ALTER TABLE "review"."education_plan_pedagogical_review_runs"
  ADD CONSTRAINT "pedagogical_review_runs_membership_fk"
  FOREIGN KEY ("owner_membership_id")
  REFERENCES "identity_access"."school_unit_memberships"("id")
  ON DELETE restrict;

ALTER TABLE "review"."education_plan_pedagogical_suggestion_reviews"
  ADD CONSTRAINT "pedagogical_suggestion_reviews_run_fk"
  FOREIGN KEY ("review_run_id")
  REFERENCES "review"."education_plan_pedagogical_review_runs"("id")
  ON DELETE cascade;

ALTER TABLE "review"."education_plan_pedagogical_suggestion_reviews"
  ADD CONSTRAINT "pedagogical_suggestion_reviews_plan_fk"
  FOREIGN KEY ("education_plan_id")
  REFERENCES "planning"."education_plans"("id")
  ON DELETE cascade;

CREATE INDEX "pedagogical_review_runs_plan_created_idx"
  ON "review"."education_plan_pedagogical_review_runs" ("education_plan_id", "created_at");

CREATE INDEX "pedagogical_review_runs_owner_idx"
  ON "review"."education_plan_pedagogical_review_runs" ("school_unit_id", "owner_membership_id");

CREATE INDEX "pedagogical_suggestion_reviews_run_idx"
  ON "review"."education_plan_pedagogical_suggestion_reviews" ("review_run_id");

CREATE INDEX "pedagogical_suggestion_reviews_plan_idx"
  ON "review"."education_plan_pedagogical_suggestion_reviews" ("education_plan_id");

CREATE OR REPLACE FUNCTION "planning"."prevent_finalized_education_plan_update"()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF OLD.status = 'FINALIZED' THEN
    RAISE EXCEPTION 'FINALIZED education plan is immutable';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER "education_plans_prevent_finalized_update"
BEFORE UPDATE ON "planning"."education_plans"
FOR EACH ROW
EXECUTE FUNCTION "planning"."prevent_finalized_education_plan_update"();