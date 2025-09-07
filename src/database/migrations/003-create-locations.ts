import { pgTable, serial, varchar, timestamp } from "drizzle-orm/pg-core";
// Create a table to store unique locations from hackathons
export const LocationsTable = pgTable("locations", {
    id: serial("id").primaryKey(),
    location: varchar("location", { length: 255 }).notNull().unique(),
    created_at: timestamp("created_at", { withTimezone: true }).defaultNow(),
    updated_at: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});
