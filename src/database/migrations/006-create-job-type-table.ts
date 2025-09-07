import { pgTable, serial, varchar, timestamp } from "drizzle-orm/pg-core";
// Create a table to store unique locations from hackathons
export const JobTypeTable = pgTable("job_type", {
    id: serial("id").primaryKey(),
    name: varchar("name", { length: 255 }).notNull().unique(),
    created_at: timestamp("created_at", { withTimezone: true }).defaultNow(),
    updated_at: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});
