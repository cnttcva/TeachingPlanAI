ALTER TABLE "review"."education_plan_pedagogical_suggestion_reviews"
ADD COLUMN "target" jsonb;

ALTER TABLE "review"."education_plan_pedagogical_suggestion_reviews"
ADD CONSTRAINT "pedagogical_suggestion_reviews_target_shape"
CHECK (
  "target" IS NULL
  OR (
    "decision" = 'ACCEPTED'
    AND jsonb_typeof("target") = 'object'
    AND ("target" ?& ARRAY['kind', 'distributionIndex', 'lessonNameSnapshot']::text[])
    AND (("target" - ARRAY['kind', 'distributionIndex', 'lessonNameSnapshot']::text[]) = '{}'::jsonb)
    AND "target"->>'kind' = 'PL3_DISTRIBUTION'
    AND jsonb_typeof("target"->'distributionIndex') = 'number'
    AND ("target"->>'distributionIndex') ~ '^[0-9]+$'
    AND jsonb_typeof("target"->'lessonNameSnapshot') = 'string'
    AND length(btrim("target"->>'lessonNameSnapshot')) BETWEEN 1 AND 500
  )
);