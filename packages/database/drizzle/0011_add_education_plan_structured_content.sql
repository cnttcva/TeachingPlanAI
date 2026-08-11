ALTER TABLE "planning"."education_plans"
  ADD COLUMN "structured_content" jsonb;

ALTER TABLE "planning"."education_plans"
  ADD CONSTRAINT "education_plans_structured_content_valid"
  CHECK (
    "structured_content" IS NULL
    OR (
      jsonb_typeof("structured_content") = 'object'
      AND "structured_content" ->> 'schemaVersion' = 'PL3/v1'
      AND jsonb_typeof("structured_content" -> 'distribution') = 'array'
      AND jsonb_typeof("structured_content" -> 'electiveTopics') = 'array'
      AND jsonb_typeof("structured_content" -> 'otherDuties') = 'array'
    )
  );