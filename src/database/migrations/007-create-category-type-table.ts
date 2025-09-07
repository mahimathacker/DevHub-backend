// Job/Internship/Gig 

import { pgTable, serial, varchar, timestamp } from "drizzle-orm/pg-core";

export const CategoryTypeTable = pgTable("category_type", {
    id: serial("id").primaryKey(),
    name: varchar("name", { length: 255 }).notNull().unique(),
    created_at: timestamp("created_at", { withTimezone: true }).defaultNow(),
    updated_at: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});


