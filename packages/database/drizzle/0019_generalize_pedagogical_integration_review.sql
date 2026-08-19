ALTER TABLE "review"."education_plan_pedagogical_review_runs"
  ADD COLUMN "integration_kind" varchar(32);
--> statement-breakpoint
UPDATE "review"."education_plan_pedagogical_review_runs"
SET "integration_kind" = 'DIGITAL_COMPETENCY'
WHERE "integration_kind" IS NULL;
--> statement-breakpoint
ALTER TABLE "review"."education_plan_pedagogical_review_runs"
  ALTER COLUMN "integration_kind" SET NOT NULL;
--> statement-breakpoint
ALTER TABLE "review"."education_plan_pedagogical_review_runs"
  ALTER COLUMN "grade_band" DROP NOT NULL;
--> statement-breakpoint
ALTER TABLE "review"."education_plan_pedagogical_review_runs"
  ALTER COLUMN "proficiency_level" DROP NOT NULL;
--> statement-breakpoint
ALTER TABLE "review"."education_plan_pedagogical_review_runs"
  DROP CONSTRAINT IF EXISTS "pedagogical_review_runs_grade_band_valid";
--> statement-breakpoint
ALTER TABLE "review"."education_plan_pedagogical_review_runs"
  DROP CONSTRAINT IF EXISTS "pedagogical_review_runs_proficiency_level_valid";
--> statement-breakpoint
ALTER TABLE "review"."education_plan_pedagogical_review_runs"
  ADD CONSTRAINT "pedagogical_review_runs_integration_kind_valid"
  CHECK ("integration_kind" IN ('DIGITAL_COMPETENCY', 'AI_EDUCATION'));
--> statement-breakpoint
ALTER TABLE "review"."education_plan_pedagogical_review_runs"
  ADD CONSTRAINT "pedagogical_review_runs_domain_context_consistent"
  CHECK (
    (
      "integration_kind" = 'DIGITAL_COMPETENCY'
      AND "grade_band" IN ('6-7', '8-9')
      AND "proficiency_level" IN ('TC1', 'TC2')
    )
    OR
    (
      "integration_kind" = 'AI_EDUCATION'
      AND "grade_band" IS NULL
      AND "proficiency_level" IS NULL
    )
  );
--> statement-breakpoint
CREATE INDEX "pedagogical_review_runs_plan_kind_created_idx"
  ON "review"."education_plan_pedagogical_review_runs"
  USING btree ("education_plan_id", "integration_kind", "created_at");
--> statement-breakpoint
ALTER TABLE "review"."education_plan_pedagogical_suggestion_reviews"
  ADD COLUMN "student_action" text;
--> statement-breakpoint
UPDATE "review"."education_plan_pedagogical_suggestion_reviews"
SET "student_action" = "student_digital_action"
WHERE "student_action" IS NULL;
--> statement-breakpoint
ALTER TABLE "review"."education_plan_pedagogical_suggestion_reviews"
  ALTER COLUMN "student_action" SET NOT NULL;
--> statement-breakpoint
ALTER TABLE "review"."education_plan_pedagogical_suggestion_reviews"
  ADD COLUMN "safety_ethics_note" text;
