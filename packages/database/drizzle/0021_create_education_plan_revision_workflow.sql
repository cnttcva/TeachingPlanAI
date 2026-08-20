ALTER TABLE "planning"."education_plans"
  ADD COLUMN "previous_plan_id" uuid;
--> statement-breakpoint
ALTER TABLE "planning"."education_plans"
  ADD COLUMN "plan_version" integer DEFAULT 1 NOT NULL;
--> statement-breakpoint
ALTER TABLE "planning"."education_plans"
  ADD CONSTRAINT "education_plans_previous_plan_fk"
  FOREIGN KEY ("previous_plan_id")
  REFERENCES "planning"."education_plans"("id")
  ON DELETE restrict;
--> statement-breakpoint
CREATE UNIQUE INDEX "education_plans_previous_plan_unique"
  ON "planning"."education_plans" ("previous_plan_id")
  WHERE "previous_plan_id" IS NOT NULL;
--> statement-breakpoint
ALTER TABLE "planning"."education_plans"
  ADD CONSTRAINT "education_plans_plan_version_positive"
  CHECK ("plan_version" >= 1);
--> statement-breakpoint
CREATE TABLE "planning"."education_plan_revision_requests" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "school_unit_id" uuid NOT NULL,
  "source_education_plan_id" uuid NOT NULL,
  "source_plan_revision" integer NOT NULL,
  "source_finalized_at" timestamp(3) with time zone NOT NULL,
  "subject_group_id" uuid NOT NULL,
  "requester_membership_id" uuid NOT NULL,
  "reason" text NOT NULL,
  "status" varchar(16) DEFAULT 'PENDING' NOT NULL,
  "reviewer_membership_id" uuid,
  "decision_note" text,
  "decided_at" timestamp(3) with time zone,
  "replacement_education_plan_id" uuid,
  "revision" integer DEFAULT 1 NOT NULL,
  "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "education_plan_revision_requests_reason_valid"
    CHECK (length(btrim("reason")) BETWEEN 1 AND 4000),
  CONSTRAINT "education_plan_revision_requests_decision_note_valid"
    CHECK (
      "decision_note" IS NULL
      OR length(btrim("decision_note")) BETWEEN 1 AND 4000
    ),
  CONSTRAINT "education_plan_revision_requests_status_valid"
    CHECK ("status" IN ('PENDING', 'APPROVED', 'REJECTED')),
  CONSTRAINT "education_plan_revision_requests_source_revision_positive"
    CHECK ("source_plan_revision" >= 1),
  CONSTRAINT "education_plan_revision_requests_revision_positive"
    CHECK ("revision" >= 1),
  CONSTRAINT "education_plan_revision_requests_state_consistent"
    CHECK (
      (
        "status" = 'PENDING'
        AND "reviewer_membership_id" IS NULL
        AND "decided_at" IS NULL
        AND "replacement_education_plan_id" IS NULL
      )
      OR
      (
        "status" = 'APPROVED'
        AND "reviewer_membership_id" IS NOT NULL
        AND "decided_at" IS NOT NULL
        AND "replacement_education_plan_id" IS NOT NULL
      )
      OR
      (
        "status" = 'REJECTED'
        AND "reviewer_membership_id" IS NOT NULL
        AND "decided_at" IS NOT NULL
        AND "replacement_education_plan_id" IS NULL
      )
    )
);
--> statement-breakpoint
ALTER TABLE "planning"."education_plan_revision_requests"
  ADD CONSTRAINT "education_plan_revision_requests_school_fk"
  FOREIGN KEY ("school_unit_id")
  REFERENCES "organization"."school_units"("id")
  ON DELETE restrict;
--> statement-breakpoint
ALTER TABLE "planning"."education_plan_revision_requests"
  ADD CONSTRAINT "education_plan_revision_requests_source_fk"
  FOREIGN KEY ("source_education_plan_id")
  REFERENCES "planning"."education_plans"("id")
  ON DELETE restrict;
--> statement-breakpoint
ALTER TABLE "planning"."education_plan_revision_requests"
  ADD CONSTRAINT "education_plan_revision_requests_group_fk"
  FOREIGN KEY ("subject_group_id")
  REFERENCES "organization"."subject_groups"("id")
  ON DELETE restrict;
--> statement-breakpoint
ALTER TABLE "planning"."education_plan_revision_requests"
  ADD CONSTRAINT "education_plan_revision_requests_requester_fk"
  FOREIGN KEY ("requester_membership_id")
  REFERENCES "identity_access"."school_unit_memberships"("id")
  ON DELETE restrict;
--> statement-breakpoint
ALTER TABLE "planning"."education_plan_revision_requests"
  ADD CONSTRAINT "education_plan_revision_requests_reviewer_fk"
  FOREIGN KEY ("reviewer_membership_id")
  REFERENCES "identity_access"."school_unit_memberships"("id")
  ON DELETE restrict;
--> statement-breakpoint
ALTER TABLE "planning"."education_plan_revision_requests"
  ADD CONSTRAINT "education_plan_revision_requests_replacement_fk"
  FOREIGN KEY ("replacement_education_plan_id")
  REFERENCES "planning"."education_plans"("id")
  ON DELETE restrict;
--> statement-breakpoint
CREATE INDEX "education_plan_revision_requests_school_idx"
  ON "planning"."education_plan_revision_requests" ("school_unit_id");
--> statement-breakpoint
CREATE INDEX "education_plan_revision_requests_group_status_idx"
  ON "planning"."education_plan_revision_requests" ("subject_group_id", "status");
--> statement-breakpoint
CREATE INDEX "education_plan_revision_requests_requester_idx"
  ON "planning"."education_plan_revision_requests" ("requester_membership_id");
--> statement-breakpoint
CREATE INDEX "education_plan_revision_requests_source_idx"
  ON "planning"."education_plan_revision_requests" ("source_education_plan_id");
--> statement-breakpoint
CREATE UNIQUE INDEX "education_plan_revision_requests_pending_source_unique"
  ON "planning"."education_plan_revision_requests" ("source_education_plan_id")
  WHERE "status" = 'PENDING';
--> statement-breakpoint
CREATE UNIQUE INDEX "education_plan_revision_requests_replacement_unique"
  ON "planning"."education_plan_revision_requests" ("replacement_education_plan_id")
  WHERE "replacement_education_plan_id" IS NOT NULL;
--> statement-breakpoint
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
