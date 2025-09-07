CREATE TABLE "jobs" (
	"id" bigint PRIMARY KEY DEFAULT nextval('jobs_id_seq') NOT NULL,
	"title" varchar(255) NOT NULL,
	"company_name" varchar(255) NOT NULL,
	"company_site" varchar(512),
	"company_logo" varchar(512),
	"location" varchar(255) NOT NULL,
	"salary_range" varchar(100),
	"apply_url" varchar(512) NOT NULL,
	"job_summary" text,
	"requirements" text,
	"responsibilities" text,
	"job_type" varchar(50),
	"category" varchar(50) DEFAULT 'Job',
	"tags" jsonb DEFAULT '[]',
	"created_at" timestamp with time zone DEFAULT now(),
	"updated_at" timestamp with time zone DEFAULT now()
);
