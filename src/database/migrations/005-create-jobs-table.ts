import { pgTable, bigint, varchar, text, jsonb, timestamp, integer } from "drizzle-orm/pg-core";
import { LocationsTable } from "./003-create-locations";
import { CategoryTable } from "./002-create-categories-table";
import { JobTypeTable } from "./006-create-job-type-table";
import { CategoryTypeTable } from "./007-create-category-type-table";

import { sql } from 'drizzle-orm';

export const JobsTable = pgTable("jobs", {
    id: bigint('id', { mode: 'number' })
        .primaryKey()
        .default(sql`nextval('jobs_id_seq')`),
    title: varchar("title", { length: 255 }).notNull(),
    company_name: varchar("company_name", { length: 255 }).notNull(),
    company_site: varchar("company_site", { length: 512 }),
    company_logo: varchar("company_logo", { length: 512 }),
    location: varchar("location", { length: 255 }).notNull(),
    location_id: integer("location_id").references(() => LocationsTable.id),
    category_id: integer("category_id").references(() => CategoryTable.id),
    job_type_id: integer("job_type_id").references(() => JobTypeTable.id), // Part-time or Full-time
    category_type_id: integer("category_type_id").references(() => CategoryTypeTable.id), // Job/Internship/Gig
    salary_range: varchar("salary_range", { length: 100 }),
    apply_url: varchar("apply_url", { length: 512 }).notNull().unique(),
    job_summary: text("job_summary"),
    requirements: text("requirements"),
    responsibilities: text("responsibilities"),
    job_type: varchar("job_type", { length: 50 }), // Part-time or Full-time
    category: varchar("category", { length: 50 }).default('Job'), // Job/Internship/Gig
    tags: jsonb("tags").default('[]'), // Array of tags stored as JSONB
    created_at: timestamp("created_at", { withTimezone: true }).defaultNow(),
    updated_at: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});
