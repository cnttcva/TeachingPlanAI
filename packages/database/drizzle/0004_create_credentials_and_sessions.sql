CREATE TABLE "identity_access"."user_credentials" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"password_hash" varchar(512) NOT NULL,
	"password_algorithm" varchar(32) DEFAULT 'SCRYPT' NOT NULL,
	"status" varchar(32) DEFAULT 'ACTIVE' NOT NULL,
	"password_changed_at" timestamp (3) with time zone NOT NULL,
	"revision" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "user_credentials_password_hash_not_blank" CHECK (length(trim("identity_access"."user_credentials"."password_hash")) > 0),
	CONSTRAINT "user_credentials_password_algorithm_valid" CHECK ("identity_access"."user_credentials"."password_algorithm" = 'SCRYPT'),
	CONSTRAINT "user_credentials_status_valid" CHECK ("identity_access"."user_credentials"."status" in ('ACTIVE', 'RESET_REQUIRED', 'DISABLED')),
	CONSTRAINT "user_credentials_revision_positive" CHECK ("identity_access"."user_credentials"."revision" >= 1)
);
--> statement-breakpoint
CREATE TABLE "identity_access"."user_sessions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_unit_membership_id" uuid NOT NULL,
	"token_hash" varchar(64) NOT NULL,
	"status" varchar(32) DEFAULT 'ACTIVE' NOT NULL,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	"last_seen_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	"expires_at" timestamp (3) with time zone NOT NULL,
	"revoked_at" timestamp (3) with time zone,
	"revision" integer DEFAULT 1 NOT NULL,
	"updated_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "user_sessions_token_hash_format_valid" CHECK ("identity_access"."user_sessions"."token_hash" ~ '^[0-9a-f]{64}$'),
	CONSTRAINT "user_sessions_status_valid" CHECK ("identity_access"."user_sessions"."status" in ('ACTIVE', 'REVOKED')),
	CONSTRAINT "user_sessions_revision_positive" CHECK ("identity_access"."user_sessions"."revision" >= 1),
	CONSTRAINT "user_sessions_expiry_order_valid" CHECK ("identity_access"."user_sessions"."expires_at" > "identity_access"."user_sessions"."created_at"),
	CONSTRAINT "user_sessions_last_seen_order_valid" CHECK ("identity_access"."user_sessions"."last_seen_at" >= "identity_access"."user_sessions"."created_at"),
	CONSTRAINT "user_sessions_revoked_order_valid" CHECK ("identity_access"."user_sessions"."revoked_at" is null or "identity_access"."user_sessions"."revoked_at" >= "identity_access"."user_sessions"."created_at"),
	CONSTRAINT "user_sessions_revoke_state_consistent" CHECK ((
          ("identity_access"."user_sessions"."status" = 'REVOKED' and "identity_access"."user_sessions"."revoked_at" is not null)
          or
          ("identity_access"."user_sessions"."status" = 'ACTIVE' and "identity_access"."user_sessions"."revoked_at" is null)
        ))
);
--> statement-breakpoint
ALTER TABLE "identity_access"."user_credentials" ADD CONSTRAINT "user_credentials_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "identity_access"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "identity_access"."user_sessions" ADD CONSTRAINT "user_sessions_school_unit_membership_id_school_unit_memberships_id_fk" FOREIGN KEY ("school_unit_membership_id") REFERENCES "identity_access"."school_unit_memberships"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "user_credentials_user_unique" ON "identity_access"."user_credentials" USING btree ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "user_sessions_token_hash_unique" ON "identity_access"."user_sessions" USING btree ("token_hash");--> statement-breakpoint
CREATE INDEX "user_sessions_membership_idx" ON "identity_access"."user_sessions" USING btree ("school_unit_membership_id");--> statement-breakpoint
CREATE INDEX "user_sessions_expires_at_idx" ON "identity_access"."user_sessions" USING btree ("expires_at");--> statement-breakpoint
CREATE INDEX "user_sessions_active_membership_expires_idx" ON "identity_access"."user_sessions" USING btree ("school_unit_membership_id","expires_at") WHERE "identity_access"."user_sessions"."status" = 'ACTIVE';