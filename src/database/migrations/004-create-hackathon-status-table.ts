import { pgTable, serial, varchar, timestamp } from "drizzle-orm/pg-core";

export const HackathonStatusTable = pgTable("hackathon_status", {
    id: serial("id").primaryKey(),
    name: varchar("name", { length: 50 }).notNull().unique(), // 'ongoing', 'upcoming', 'past'
    created_at: timestamp("created_at", { withTimezone: true }).defaultNow(),
    updated_at: timestamp("updated_at", { withTimezone: true }).defaultNow(),
}); 