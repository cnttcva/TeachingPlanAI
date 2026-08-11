ALTER TABLE "planning"."education_plans" ADD COLUMN "subject_group_name" varchar(240);--> statement-breakpoint
ALTER TABLE "planning"."education_plans" ADD COLUMN "signing_place" varchar(160);--> statement-breakpoint
ALTER TABLE "planning"."education_plans" ADD COLUMN "signing_date" date;--> statement-breakpoint
ALTER TABLE "planning"."education_plans" ADD CONSTRAINT "education_plans_subject_group_name_not_blank" CHECK ("planning"."education_plans"."subject_group_name" is null or length(trim("planning"."education_plans"."subject_group_name")) > 0);--> statement-breakpoint
ALTER TABLE "planning"."education_plans" ADD CONSTRAINT "education_plans_signing_place_not_blank" CHECK ("planning"."education_plans"."signing_place" is null or length(trim("planning"."education_plans"."signing_place")) > 0);
