CREATE TABLE "users" (
	"id" uuid PRIMARY KEY NOT NULL
);
--> statement-breakpoint
CREATE TABLE "profiles" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text,
	"username" text,
	"display_name" text,
	"bio" text,
	"email" text,
	"avatar_url" text,
	"created_at" timestamp with time zone DEFAULT now(),
	"updated_at" timestamp with time zone DEFAULT now(),
	CONSTRAINT "profiles_user_id_unique" UNIQUE("user_id"),
	CONSTRAINT "profiles_username_unique" UNIQUE("username"),
	CONSTRAINT "profiles_email_unique" UNIQUE("email")
);
--> statement-breakpoint
CREATE TABLE "qa_categories" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"slug" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now(),
	"updated_at" timestamp with time zone DEFAULT now(),
	CONSTRAINT "qa_categories_name_unique" UNIQUE("name"),
	CONSTRAINT "qa_categories_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "questions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text,
	"title" text NOT NULL,
	"slug" text NOT NULL,
	"description" text,
	"images" jsonb DEFAULT '[]',
	"category_id" uuid,
	"status" text DEFAULT 'open',
	"view_count" integer DEFAULT 0,
	"votes" jsonb DEFAULT '{}',
	"created_at" timestamp with time zone DEFAULT now(),
	"updated_at" timestamp with time zone DEFAULT now(),
	CONSTRAINT "questions_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "answers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"question_id" uuid,
	"user_id" text,
	"description" text,
	"images" jsonb DEFAULT '[]',
	"votes" jsonb DEFAULT '{}',
	"is_best" boolean DEFAULT false,
	"view_count" integer DEFAULT 0,
	"created_at" timestamp with time zone DEFAULT now(),
	"updated_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
ALTER TABLE "learning_resources" ALTER COLUMN "title" SET DATA TYPE varchar;--> statement-breakpoint
ALTER TABLE "learning_resources" ALTER COLUMN "url" SET DATA TYPE varchar;--> statement-breakpoint
ALTER TABLE "learning_resources" ALTER COLUMN "image_url" SET DATA TYPE varchar;--> statement-breakpoint
ALTER TABLE "learning_resources" ALTER COLUMN "platform" SET DATA TYPE varchar;--> statement-breakpoint
ALTER TABLE "learning_resources" ALTER COLUMN "content_by" SET DATA TYPE varchar;--> statement-breakpoint
ALTER TABLE "learning_resources" ALTER COLUMN "language" SET DATA TYPE varchar;--> statement-breakpoint
ALTER TABLE "learning_resources" ALTER COLUMN "type_name" SET DATA TYPE varchar;--> statement-breakpoint
ALTER TABLE "learning_resources" ALTER COLUMN "price_type" SET DATA TYPE varchar;--> statement-breakpoint
ALTER TABLE "learning_resources" ALTER COLUMN "difficulty_level" SET DATA TYPE varchar;--> statement-breakpoint
ALTER TABLE "questions" ADD CONSTRAINT "questions_category_id_qa_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."qa_categories"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "answers" ADD CONSTRAINT "answers_question_id_questions_id_fk" FOREIGN KEY ("question_id") REFERENCES "public"."questions"("id") ON DELETE cascade ON UPDATE no action;