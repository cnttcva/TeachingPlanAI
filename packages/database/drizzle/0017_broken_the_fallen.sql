ALTER TABLE "planning"."subject_group_plans" ADD COLUMN "structured_content" jsonb;--> statement-breakpoint
ALTER TABLE "planning"."subject_group_plans" ADD CONSTRAINT "subject_group_plans_structured_content_valid" CHECK ((
        "planning"."subject_group_plans"."structured_content" is null
        or (
          jsonb_typeof("planning"."subject_group_plans"."structured_content") = 'object'
          and "planning"."subject_group_plans"."structured_content"->>'schemaVersion' = 'PL1/v1'
          and jsonb_typeof("planning"."subject_group_plans"."structured_content"->'documents') = 'array'
        )
      ));