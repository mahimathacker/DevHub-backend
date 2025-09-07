CREATE TABLE "job_type" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" varchar(255) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now(),
	"updated_at" timestamp with time zone DEFAULT now(),
	CONSTRAINT "job_type_name_unique" UNIQUE("name")
);
--> statement-breakpoint
CREATE TABLE "category_type" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" varchar(255) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now(),
	"updated_at" timestamp with time zone DEFAULT now(),
	CONSTRAINT "category_type_name_unique" UNIQUE("name")
);
--> statement-breakpoint
ALTER TABLE "jobs" ADD COLUMN "location_id" integer;--> statement-breakpoint
ALTER TABLE "jobs" ADD COLUMN "category_id" integer;--> statement-breakpoint
ALTER TABLE "jobs" ADD COLUMN "job_type_id" integer;--> statement-breakpoint
ALTER TABLE "jobs" ADD COLUMN "category_type_id" integer;--> statement-breakpoint
ALTER TABLE "jobs" ADD CONSTRAINT "jobs_location_id_locations_id_fk" FOREIGN KEY ("location_id") REFERENCES "public"."locations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "jobs" ADD CONSTRAINT "jobs_category_id_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."categories"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "jobs" ADD CONSTRAINT "jobs_job_type_id_job_type_id_fk" FOREIGN KEY ("job_type_id") REFERENCES "public"."job_type"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "jobs" ADD CONSTRAINT "jobs_category_type_id_category_type_id_fk" FOREIGN KEY ("category_type_id") REFERENCES "public"."category_type"("id") ON DELETE no action ON UPDATE no action;