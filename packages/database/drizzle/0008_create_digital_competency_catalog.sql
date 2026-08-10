CREATE TABLE "digital_competency"."components" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"framework_version_id" uuid NOT NULL,
	"domain_id" uuid NOT NULL,
	"code" varchar(16) NOT NULL,
	"name" varchar(240) NOT NULL,
	"sort_order" integer NOT NULL,
	"mapping_metadata" jsonb NOT NULL,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "digital_competency_components_code_not_blank" CHECK (length(trim("digital_competency"."components"."code")) > 0),
	CONSTRAINT "digital_competency_components_name_not_blank" CHECK (length(trim("digital_competency"."components"."name")) > 0),
	CONSTRAINT "digital_competency_components_sort_order_positive" CHECK ("digital_competency"."components"."sort_order" > 0)
);
--> statement-breakpoint
CREATE TABLE "digital_competency"."domains" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"framework_version_id" uuid NOT NULL,
	"code" varchar(16) NOT NULL,
	"name" varchar(240) NOT NULL,
	"sort_order" integer NOT NULL,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "digital_competency_domains_code_not_blank" CHECK (length(trim("digital_competency"."domains"."code")) > 0),
	CONSTRAINT "digital_competency_domains_name_not_blank" CHECK (length(trim("digital_competency"."domains"."name")) > 0),
	CONSTRAINT "digital_competency_domains_sort_order_positive" CHECK ("digital_competency"."domains"."sort_order" > 0)
);
--> statement-breakpoint
CREATE TABLE "digital_competency"."framework_versions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"framework_id" uuid NOT NULL,
	"version" varchar(64) NOT NULL,
	"status" varchar(16) DEFAULT 'DRAFT' NOT NULL,
	"expected_component_count" integer DEFAULT 24 NOT NULL,
	"expected_indicator_count" integer DEFAULT 109 NOT NULL,
	"source_file_name" varchar(255),
	"source_sha256" varchar(64),
	"activated_at" timestamp (3) with time zone,
	"revision" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "digital_competency_framework_versions_version_not_blank" CHECK (length(trim("digital_competency"."framework_versions"."version")) > 0),
	CONSTRAINT "digital_competency_framework_versions_status_valid" CHECK ("digital_competency"."framework_versions"."status" in ('DRAFT', 'ACTIVE', 'RETIRED')),
	CONSTRAINT "digital_competency_framework_versions_component_count_positive" CHECK ("digital_competency"."framework_versions"."expected_component_count" > 0),
	CONSTRAINT "digital_competency_framework_versions_indicator_count_positive" CHECK ("digital_competency"."framework_versions"."expected_indicator_count" > 0),
	CONSTRAINT "digital_competency_framework_versions_revision_positive" CHECK ("digital_competency"."framework_versions"."revision" >= 1),
	CONSTRAINT "digital_competency_framework_versions_activation_consistent" CHECK ((
          ("digital_competency"."framework_versions"."status" = 'DRAFT' and "digital_competency"."framework_versions"."activated_at" is null)
          or
          ("digital_competency"."framework_versions"."status" in ('ACTIVE', 'RETIRED') and "digital_competency"."framework_versions"."activated_at" is not null)
        )),
	CONSTRAINT "digital_competency_framework_versions_sha256_format" CHECK ((
          "digital_competency"."framework_versions"."source_sha256" is null
          or
          "digital_competency"."framework_versions"."source_sha256" ~ '^[0-9a-f]{64}$'
        ))
);
--> statement-breakpoint
CREATE TABLE "digital_competency"."frameworks" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"code" varchar(64) NOT NULL,
	"name" varchar(240) NOT NULL,
	"revision" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "digital_competency_frameworks_code_not_blank" CHECK (length(trim("digital_competency"."frameworks"."code")) > 0),
	CONSTRAINT "digital_competency_frameworks_name_not_blank" CHECK (length(trim("digital_competency"."frameworks"."name")) > 0),
	CONSTRAINT "digital_competency_frameworks_revision_positive" CHECK ("digital_competency"."frameworks"."revision" >= 1)
);
--> statement-breakpoint
CREATE TABLE "digital_competency"."indicator_versions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"framework_version_id" uuid NOT NULL,
	"indicator_id" uuid NOT NULL,
	"component_id" uuid NOT NULL,
	"code" varchar(32) NOT NULL,
	"grade_band" varchar(32) NOT NULL,
	"proficiency_level" varchar(32) NOT NULL,
	"suffix" varchar(16) NOT NULL,
	"description" text NOT NULL,
	"trigger_keywords" jsonb NOT NULL,
	"source_reference" text NOT NULL,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "digital_competency_indicator_versions_code_not_blank" CHECK (length(trim("digital_competency"."indicator_versions"."code")) > 0),
	CONSTRAINT "digital_competency_indicator_versions_grade_band_not_blank" CHECK (length(trim("digital_competency"."indicator_versions"."grade_band")) > 0),
	CONSTRAINT "digital_competency_indicator_versions_level_not_blank" CHECK (length(trim("digital_competency"."indicator_versions"."proficiency_level")) > 0),
	CONSTRAINT "digital_competency_indicator_versions_suffix_not_blank" CHECK (length(trim("digital_competency"."indicator_versions"."suffix")) > 0),
	CONSTRAINT "digital_competency_indicator_versions_description_not_blank" CHECK (length(trim("digital_competency"."indicator_versions"."description")) > 0),
	CONSTRAINT "digital_competency_indicator_versions_source_not_blank" CHECK (length(trim("digital_competency"."indicator_versions"."source_reference")) > 0)
);
--> statement-breakpoint
CREATE TABLE "digital_competency"."indicators" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"framework_id" uuid NOT NULL,
	"stable_code" varchar(32) NOT NULL,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "digital_competency_indicators_stable_code_not_blank" CHECK (length(trim("digital_competency"."indicators"."stable_code")) > 0)
);
--> statement-breakpoint
ALTER TABLE "digital_competency"."components" ADD CONSTRAINT "components_framework_version_id_framework_versions_id_fk" FOREIGN KEY ("framework_version_id") REFERENCES "digital_competency"."framework_versions"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "digital_competency"."components" ADD CONSTRAINT "components_domain_id_domains_id_fk" FOREIGN KEY ("domain_id") REFERENCES "digital_competency"."domains"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "digital_competency"."domains" ADD CONSTRAINT "domains_framework_version_id_framework_versions_id_fk" FOREIGN KEY ("framework_version_id") REFERENCES "digital_competency"."framework_versions"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "digital_competency"."framework_versions" ADD CONSTRAINT "framework_versions_framework_id_frameworks_id_fk" FOREIGN KEY ("framework_id") REFERENCES "digital_competency"."frameworks"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "digital_competency"."indicator_versions" ADD CONSTRAINT "indicator_versions_framework_version_id_framework_versions_id_fk" FOREIGN KEY ("framework_version_id") REFERENCES "digital_competency"."framework_versions"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "digital_competency"."indicator_versions" ADD CONSTRAINT "indicator_versions_indicator_id_indicators_id_fk" FOREIGN KEY ("indicator_id") REFERENCES "digital_competency"."indicators"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "digital_competency"."indicator_versions" ADD CONSTRAINT "indicator_versions_component_id_components_id_fk" FOREIGN KEY ("component_id") REFERENCES "digital_competency"."components"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "digital_competency"."indicators" ADD CONSTRAINT "indicators_framework_id_frameworks_id_fk" FOREIGN KEY ("framework_id") REFERENCES "digital_competency"."frameworks"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "digital_competency_components_version_code_uq" ON "digital_competency"."components" USING btree ("framework_version_id","code");--> statement-breakpoint
CREATE INDEX "digital_competency_components_domain_idx" ON "digital_competency"."components" USING btree ("domain_id");--> statement-breakpoint
CREATE UNIQUE INDEX "digital_competency_domains_version_code_uq" ON "digital_competency"."domains" USING btree ("framework_version_id","code");--> statement-breakpoint
CREATE INDEX "digital_competency_domains_version_idx" ON "digital_competency"."domains" USING btree ("framework_version_id");--> statement-breakpoint
CREATE UNIQUE INDEX "digital_competency_framework_versions_framework_version_uq" ON "digital_competency"."framework_versions" USING btree ("framework_id","version");--> statement-breakpoint
CREATE INDEX "digital_competency_framework_versions_status_idx" ON "digital_competency"."framework_versions" USING btree ("status");--> statement-breakpoint
CREATE UNIQUE INDEX "digital_competency_frameworks_code_uq" ON "digital_competency"."frameworks" USING btree ("code");--> statement-breakpoint
CREATE UNIQUE INDEX "digital_competency_indicator_versions_version_code_uq" ON "digital_competency"."indicator_versions" USING btree ("framework_version_id","code");--> statement-breakpoint
CREATE UNIQUE INDEX "digital_competency_indicator_versions_version_indicator_uq" ON "digital_competency"."indicator_versions" USING btree ("framework_version_id","indicator_id");--> statement-breakpoint
CREATE INDEX "digital_competency_indicator_versions_component_idx" ON "digital_competency"."indicator_versions" USING btree ("component_id");--> statement-breakpoint
CREATE UNIQUE INDEX "digital_competency_indicators_framework_stable_code_uq" ON "digital_competency"."indicators" USING btree ("framework_id","stable_code");