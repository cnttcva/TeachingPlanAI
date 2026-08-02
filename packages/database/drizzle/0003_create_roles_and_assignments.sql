CREATE TABLE "identity_access"."membership_role_assignments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_unit_membership_id" uuid NOT NULL,
	"role_id" uuid NOT NULL,
	"status" varchar(32) DEFAULT 'ACTIVE' NOT NULL,
	"assigned_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	"revoked_at" timestamp (3) with time zone,
	"revision" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "membership_role_assignments_status_valid" CHECK ("identity_access"."membership_role_assignments"."status" in ('ACTIVE', 'REVOKED')),
	CONSTRAINT "membership_role_assignments_revision_positive" CHECK ("identity_access"."membership_role_assignments"."revision" >= 1),
	CONSTRAINT "membership_role_assignments_date_order_valid" CHECK ("identity_access"."membership_role_assignments"."revoked_at" is null or "identity_access"."membership_role_assignments"."revoked_at" >= "identity_access"."membership_role_assignments"."assigned_at"),
	CONSTRAINT "membership_role_assignments_revoke_state_consistent" CHECK ((
          ("identity_access"."membership_role_assignments"."status" = 'REVOKED' and "identity_access"."membership_role_assignments"."revoked_at" is not null)
          or
          ("identity_access"."membership_role_assignments"."status" = 'ACTIVE' and "identity_access"."membership_role_assignments"."revoked_at" is null)
        ))
);
--> statement-breakpoint
CREATE TABLE "identity_access"."roles" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"code" varchar(64) NOT NULL,
	"name" varchar(255) NOT NULL,
	"description" varchar(1000),
	"status" varchar(32) DEFAULT 'ACTIVE' NOT NULL,
	"revision" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "roles_code_not_blank" CHECK (length(trim("identity_access"."roles"."code")) > 0),
	CONSTRAINT "roles_code_format_valid" CHECK ("identity_access"."roles"."code" ~ '^[A-Z][A-Z0-9_]*$'),
	CONSTRAINT "roles_name_not_blank" CHECK (length(trim("identity_access"."roles"."name")) > 0),
	CONSTRAINT "roles_status_valid" CHECK ("identity_access"."roles"."status" in ('ACTIVE', 'ARCHIVED')),
	CONSTRAINT "roles_revision_positive" CHECK ("identity_access"."roles"."revision" >= 1)
);
--> statement-breakpoint
ALTER TABLE "identity_access"."membership_role_assignments" ADD CONSTRAINT "membership_role_assignments_school_unit_membership_id_school_unit_memberships_id_fk" FOREIGN KEY ("school_unit_membership_id") REFERENCES "identity_access"."school_unit_memberships"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "identity_access"."membership_role_assignments" ADD CONSTRAINT "membership_role_assignments_role_id_roles_id_fk" FOREIGN KEY ("role_id") REFERENCES "identity_access"."roles"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "membership_role_assignments_active_unique" ON "identity_access"."membership_role_assignments" USING btree ("school_unit_membership_id","role_id") WHERE "identity_access"."membership_role_assignments"."status" = 'ACTIVE';--> statement-breakpoint
CREATE INDEX "membership_role_assignments_membership_idx" ON "identity_access"."membership_role_assignments" USING btree ("school_unit_membership_id");--> statement-breakpoint
CREATE INDEX "membership_role_assignments_role_idx" ON "identity_access"."membership_role_assignments" USING btree ("role_id");--> statement-breakpoint
CREATE UNIQUE INDEX "roles_code_unique" ON "identity_access"."roles" USING btree ("code");