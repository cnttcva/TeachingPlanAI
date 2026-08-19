ALTER TABLE "review"."education_plan_pedagogical_suggestion_reviews"
  ADD COLUMN "legacy_target_missing" boolean DEFAULT false NOT NULL;
--> statement-breakpoint
UPDATE "review"."education_plan_pedagogical_suggestion_reviews"
SET "legacy_target_missing" = true
WHERE "decision" = 'ACCEPTED'
  AND "target" IS NULL;
--> statement-breakpoint
ALTER TABLE "review"."education_plan_pedagogical_suggestion_reviews"
  DROP CONSTRAINT IF EXISTS "pedagogical_suggestion_reviews_target_shape";
--> statement-breakpoint
ALTER TABLE "review"."education_plan_pedagogical_suggestion_reviews"
  ADD CONSTRAINT "pedagogical_suggestion_reviews_target_shape"
  CHECK (
    (
      "decision" = 'PENDING'
      AND "legacy_target_missing" = false
      AND (
        "target" IS NULL
        OR (
          jsonb_typeof("target") = 'object'
          AND "target" ?& ARRAY['kind', 'distributionIndex', 'lessonNameSnapshot']::text[]
          AND ("target" - ARRAY['kind', 'distributionIndex', 'lessonNameSnapshot']::text[]) = '{}'::jsonb
          AND "target"->>'kind' = 'PL3_DISTRIBUTION'
          AND jsonb_typeof("target"->'distributionIndex') = 'number'
          AND "target"->>'distributionIndex' ~ '^[0-9]+$'
          AND jsonb_typeof("target"->'lessonNameSnapshot') = 'string'
          AND length(btrim("target"->>'lessonNameSnapshot')) BETWEEN 1 AND 500
        )
      )
    )
    OR
    (
      "decision" = 'ACCEPTED'
      AND (
        (
          "legacy_target_missing" = false
          AND jsonb_typeof("target") = 'object'
          AND "target" ?& ARRAY['kind', 'distributionIndex', 'lessonNameSnapshot']::text[]
          AND ("target" - ARRAY['kind', 'distributionIndex', 'lessonNameSnapshot']::text[]) = '{}'::jsonb
          AND "target"->>'kind' = 'PL3_DISTRIBUTION'
          AND jsonb_typeof("target"->'distributionIndex') = 'number'
          AND "target"->>'distributionIndex' ~ '^[0-9]+$'
          AND jsonb_typeof("target"->'lessonNameSnapshot') = 'string'
          AND length(btrim("target"->>'lessonNameSnapshot')) BETWEEN 1 AND 500
        )
        OR (
          "legacy_target_missing" = true
          AND "target" IS NULL
        )
      )
    )
    OR
    (
      "decision" = 'REJECTED'
      AND "legacy_target_missing" = false
      AND "target" IS NULL
    )
  );
