CREATE TABLE "ai_orchestration"."school_unit_ai_provider_configs" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "school_unit_id" uuid NOT NULL,
  "provider" varchar(32) NOT NULL,
  "model" varchar(128) NOT NULL,
  "status" varchar(16) DEFAULT 'ACTIVE' NOT NULL,
  "credential_algorithm" varchar(32) DEFAULT 'AES-256-GCM' NOT NULL,
  "credential_version" integer DEFAULT 1 NOT NULL,
  "credential_ciphertext" text NOT NULL,
  "credential_iv" varchar(64) NOT NULL,
  "credential_auth_tag" varchar(64) NOT NULL,
  "revision" integer DEFAULT 1 NOT NULL,
  "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,

  CONSTRAINT "school_unit_ai_provider_configs_provider_valid"
    CHECK ("provider" = 'GEMINI'),

  CONSTRAINT "school_unit_ai_provider_configs_model_not_blank"
    CHECK (length(trim("model")) > 0),

  CONSTRAINT "school_unit_ai_provider_configs_status_valid"
    CHECK ("status" IN ('ACTIVE', 'DISABLED')),

  CONSTRAINT "school_unit_ai_provider_configs_algorithm_valid"
    CHECK ("credential_algorithm" = 'AES-256-GCM'),

  CONSTRAINT "school_unit_ai_provider_configs_credential_version_valid"
    CHECK ("credential_version" = 1),

  CONSTRAINT "school_unit_ai_provider_configs_ciphertext_valid"
    CHECK ("credential_ciphertext" ~ '^[A-Za-z0-9_-]+$'),

  CONSTRAINT "school_unit_ai_provider_configs_iv_valid"
    CHECK ("credential_iv" ~ '^[A-Za-z0-9_-]{16}$'),

  CONSTRAINT "school_unit_ai_provider_configs_auth_tag_valid"
    CHECK ("credential_auth_tag" ~ '^[A-Za-z0-9_-]{22}$'),

  CONSTRAINT "school_unit_ai_provider_configs_revision_positive"
    CHECK ("revision" >= 1)
);
--> statement-breakpoint

ALTER TABLE "ai_orchestration"."school_unit_ai_provider_configs"
  ADD CONSTRAINT "school_unit_ai_provider_configs_school_fk"
  FOREIGN KEY ("school_unit_id")
  REFERENCES "organization"."school_units"("id")
  ON DELETE restrict;
--> statement-breakpoint

CREATE UNIQUE INDEX
  "school_unit_ai_provider_configs_school_provider_uq"
  ON "ai_orchestration"."school_unit_ai_provider_configs"
  ("school_unit_id", "provider");
--> statement-breakpoint

CREATE INDEX
  "school_unit_ai_provider_configs_school_status_idx"
  ON "ai_orchestration"."school_unit_ai_provider_configs"
  ("school_unit_id", "status");