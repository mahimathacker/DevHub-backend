import { pgTable, serial, varchar, timestamp } from "drizzle-orm/pg-core";

export const ResourcesTypesTable = pgTable("resources_types", {
    id: serial("id").primaryKey(),
    name: varchar("name", { length: 255 }).notNull(),
    created_at: timestamp("created_at").defaultNow(),
    updated_at: timestamp("updated_at").defaultNow(),
})