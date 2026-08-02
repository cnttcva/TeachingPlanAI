CREATE TABLE "identity_access"."school_unit_memberships" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_unit_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"status" varchar(32) DEFAULT 'ACTIVE' NOT NULL,
	"joined_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	"ended_at" timestamp (3) with time zone,
	"revision" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "school_unit_memberships_status_valid" CHECK ("identity_access"."school_unit_memberships"."status" in ('ACTIVE', 'SUSPENDED', 'ENDED')),
	CONSTRAINT "school_unit_memberships_revision_positive" CHECK ("identity_access"."school_unit_memberships"."revision" >= 1),
	CONSTRAINT "school_unit_memberships_date_order_valid" CHECK ("identity_access"."school_unit_memberships"."ended_at" is null or "identity_access"."school_unit_memberships"."ended_at" >= "identity_access"."school_unit_memberships"."joined_at"),
	CONSTRAINT "school_unit_memberships_end_state_consistent" CHECK ((
          ("identity_access"."school_unit_memberships"."status" = 'ENDED' and "identity_access"."school_unit_memberships"."ended_at" is not null)
          or
          ("identity_access"."school_unit_memberships"."status" <> 'ENDED' and "identity_access"."school_unit_memberships"."ended_at" is null)
        ))
);
--> statement-breakpoint
CREATE TABLE "identity_access"."users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"email" varchar(320) NOT NULL,
	"display_name" varchar(255) NOT NULL,
	"status" varchar(32) DEFAULT 'ACTIVE' NOT NULL,
	"revision" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "users_email_not_blank" CHECK (length(trim("identity_access"."users"."email")) > 0),
	CONSTRAINT "users_display_name_not_blank" CHECK (length(trim("identity_access"."users"."display_name")) > 0),
	CONSTRAINT "users_status_valid" CHECK ("identity_access"."users"."status" in ('ACTIVE', 'SUSPENDED', 'ARCHIVED')),
	CONSTRAINT "users_revision_positive" CHECK ("identity_access"."users"."revision" >= 1)
);
--> statement-breakpoint
ALTER TABLE "identity_access"."school_unit_memberships" ADD CONSTRAINT "school_unit_memberships_school_unit_id_school_units_id_fk" FOREIGN KEY ("school_unit_id") REFERENCES "organization"."school_units"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "identity_access"."school_unit_memberships" ADD CONSTRAINT "school_unit_memberships_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "identity_access"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "school_unit_memberships_school_user_unique" ON "identity_access"."school_unit_memberships" USING btree ("school_unit_id","user_id");--> statement-breakpoint
CREATE INDEX "school_unit_memberships_user_idx" ON "identity_access"."school_unit_memberships" USING btree ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "users_email_unique" ON "identity_access"."users" USING btree ("email");