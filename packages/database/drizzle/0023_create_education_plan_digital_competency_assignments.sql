CREATE TABLE "planning"."education_plan_digital_competency_assignments" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "school_unit_id" uuid NOT NULL,
  "education_plan_id" uuid NOT NULL,
  "plan_revision" integer NOT NULL,
  "target_kind" varchar(32) DEFAULT 'PL3_DISTRIBUTION' NOT NULL,
  "distribution_index" integer NOT NULL,
  "lesson_name_snapshot" varchar(500) NOT NULL,
  "digital_competency_component_id" uuid NOT NULL,
  "framework_version_snapshot" varchar(64) NOT NULL,
  "grade_band" varchar(8) NOT NULL,
  "proficiency_level" varchar(8) NOT NULL,
  "component_code_snapshot" varchar(16) NOT NULL,
  "component_name_snapshot" varchar(240) NOT NULL,
  "origin" varchar(24) NOT NULL,
  "state" varchar(16) DEFAULT 'ACTIVE' NOT NULL,
  "subject_requirement_refs" jsonb DEFAULT '[]'::jsonb NOT NULL,
  "source_review_id" uuid,
  "source_review_revision" integer,
  "integration_suggestion" text NOT NULL,
  "learning_activity" text NOT NULL,
  "student_digital_action" text NOT NULL,
  "product_evidence" text NOT NULL,
  "assessment_suggestion" text NOT NULL,
  "rationale" text NOT NULL,
  "safety_ethics_note" text,
  "created_by_membership_id" uuid NOT NULL,
  "updated_by_membership_id" uuid NOT NULL,
  "removed_by_membership_id" uuid,
  "removed_at" timestamp(3) with time zone,
  "revision" integer DEFAULT 1 NOT NULL,
  "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,

  CONSTRAINT "edu_plan_dc_assignments_plan_revision_positive"
    CHECK ("plan_revision" >= 1),

  CONSTRAINT "edu_plan_dc_assignments_distribution_index_nonnegative"
    CHECK ("distribution_index" >= 0),

  CONSTRAINT "edu_plan_dc_assignments_target_kind_valid"
    CHECK ("target_kind" = 'PL3_DISTRIBUTION'),

  CONSTRAINT "edu_plan_dc_assignments_lesson_name_not_blank"
    CHECK (length(trim("lesson_name_snapshot")) > 0),

  CONSTRAINT "edu_plan_dc_assignments_framework_version_not_blank"
    CHECK (length(trim("framework_version_snapshot")) > 0),

  CONSTRAINT "edu_plan_dc_assignments_grade_band_valid"
    CHECK ("grade_band" IN ('6-7', '8-9')),

  CONSTRAINT "edu_plan_dc_assignments_proficiency_level_valid"
    CHECK ("proficiency_level" IN ('TC1', 'TC2')),

  CONSTRAINT "edu_plan_dc_assignments_component_code_not_blank"
    CHECK (length(trim("component_code_snapshot")) > 0),

  CONSTRAINT "edu_plan_dc_assignments_component_name_not_blank"
    CHECK (length(trim("component_name_snapshot")) > 0),

  CONSTRAINT "edu_plan_dc_assignments_origin_valid"
    CHECK ("origin" IN ('AI_ACCEPTED', 'TEACHER_MANUAL')),

  CONSTRAINT "edu_plan_dc_assignments_state_valid"
    CHECK ("state" IN ('ACTIVE', 'REMOVED')),

  CONSTRAINT "edu_plan_dc_assignments_requirement_refs_array"
    CHECK (jsonb_typeof("subject_requirement_refs") = 'array'),

  CONSTRAINT "edu_plan_dc_assignments_source_review_revision_positive"
    CHECK ("source_review_revision" IS NULL OR "source_review_revision" >= 1),

  CONSTRAINT "edu_plan_dc_assignments_origin_consistent"
    CHECK (
      (
        "origin" = 'AI_ACCEPTED'
        AND "source_review_id" IS NOT NULL
        AND "source_review_revision" IS NOT NULL
        AND jsonb_array_length("subject_requirement_refs") > 0
      )
      OR
      (
        "origin" = 'TEACHER_MANUAL'
        AND "source_review_id" IS NULL
        AND "source_review_revision" IS NULL
      )
    ),

  CONSTRAINT "edu_plan_dc_assignments_removal_consistent"
    CHECK (
      (
        "state" = 'ACTIVE'
        AND "removed_at" IS NULL
        AND "removed_by_membership_id" IS NULL
      )
      OR
      (
        "state" = 'REMOVED'
        AND "removed_at" IS NOT NULL
        AND "removed_by_membership_id" IS NOT NULL
      )
    ),

  CONSTRAINT "edu_plan_dc_assignments_integration_suggestion_not_blank"
    CHECK (length(trim("integration_suggestion")) > 0),

  CONSTRAINT "edu_plan_dc_assignments_learning_activity_not_blank"
    CHECK (length(trim("learning_activity")) > 0),

  CONSTRAINT "edu_plan_dc_assignments_student_action_not_blank"
    CHECK (length(trim("student_digital_action")) > 0),

  CONSTRAINT "edu_plan_dc_assignments_product_evidence_not_blank"
    CHECK (length(trim("product_evidence")) > 0),

  CONSTRAINT "edu_plan_dc_assignments_assessment_not_blank"
    CHECK (length(trim("assessment_suggestion")) > 0),

  CONSTRAINT "edu_plan_dc_assignments_rationale_not_blank"
    CHECK (length(trim("rationale")) > 0),

  CONSTRAINT "edu_plan_dc_assignments_safety_note_not_blank"
    CHECK ("safety_ethics_note" IS NULL OR length(trim("safety_ethics_note")) > 0),

  CONSTRAINT "edu_plan_dc_assignments_revision_positive"
    CHECK ("revision" >= 1),

  CONSTRAINT "edu_plan_dc_assignments_removed_time_order_valid"
    CHECK ("removed_at" IS NULL OR "removed_at" >= "created_at")
);
--> statement-breakpoint

ALTER TABLE "planning"."education_plan_digital_competency_assignments"
  ADD CONSTRAINT "edu_plan_dc_assignments_school_fk"
  FOREIGN KEY ("school_unit_id")
  REFERENCES "organization"."school_units"("id")
  ON DELETE restrict;
--> statement-breakpoint

ALTER TABLE "planning"."education_plan_digital_competency_assignments"
  ADD CONSTRAINT "edu_plan_dc_assignments_plan_fk"
  FOREIGN KEY ("education_plan_id")
  REFERENCES "planning"."education_plans"("id")
  ON DELETE restrict;
--> statement-breakpoint

ALTER TABLE "planning"."education_plan_digital_competency_assignments"
  ADD CONSTRAINT "edu_plan_dc_assignments_component_fk"
  FOREIGN KEY ("digital_competency_component_id")
  REFERENCES "digital_competency"."components"("id")
  ON DELETE restrict;
--> statement-breakpoint

ALTER TABLE "planning"."education_plan_digital_competency_assignments"
  ADD CONSTRAINT "edu_plan_dc_assignments_source_review_fk"
  FOREIGN KEY ("source_review_id")
  REFERENCES "review"."education_plan_pedagogical_suggestion_reviews"("id")
  ON DELETE restrict;
--> statement-breakpoint

ALTER TABLE "planning"."education_plan_digital_competency_assignments"
  ADD CONSTRAINT "edu_plan_dc_assignments_created_by_fk"
  FOREIGN KEY ("created_by_membership_id")
  REFERENCES "identity_access"."school_unit_memberships"("id")
  ON DELETE restrict;
--> statement-breakpoint

ALTER TABLE "planning"."education_plan_digital_competency_assignments"
  ADD CONSTRAINT "edu_plan_dc_assignments_updated_by_fk"
  FOREIGN KEY ("updated_by_membership_id")
  REFERENCES "identity_access"."school_unit_memberships"("id")
  ON DELETE restrict;
--> statement-breakpoint

ALTER TABLE "planning"."education_plan_digital_competency_assignments"
  ADD CONSTRAINT "edu_plan_dc_assignments_removed_by_fk"
  FOREIGN KEY ("removed_by_membership_id")
  REFERENCES "identity_access"."school_unit_memberships"("id")
  ON DELETE restrict;
--> statement-breakpoint

CREATE INDEX "edu_plan_dc_assignments_plan_revision_idx"
  ON "planning"."education_plan_digital_competency_assignments"
  ("school_unit_id", "education_plan_id", "plan_revision");
--> statement-breakpoint

CREATE INDEX "edu_plan_dc_assignments_component_idx"
  ON "planning"."education_plan_digital_competency_assignments"
  ("digital_competency_component_id");
--> statement-breakpoint

CREATE INDEX "edu_plan_dc_assignments_created_by_idx"
  ON "planning"."education_plan_digital_competency_assignments"
  ("created_by_membership_id");
--> statement-breakpoint

CREATE UNIQUE INDEX "edu_plan_dc_assignments_active_target_component_uq"
  ON "planning"."education_plan_digital_competency_assignments"
  (
    "school_unit_id",
    "education_plan_id",
    "plan_revision",
    "distribution_index",
    "digital_competency_component_id"
  )
  WHERE "state" = 'ACTIVE';
--> statement-breakpoint

CREATE UNIQUE INDEX "edu_plan_dc_assignments_source_review_uq"
  ON "planning"."education_plan_digital_competency_assignments"
  ("source_review_id")
  WHERE "source_review_id" IS NOT NULL;
