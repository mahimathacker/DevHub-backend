import { pgTable, uuid, text, timestamp, integer } from "drizzle-orm/pg-core";

export const TagsTable = pgTable("tags", {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull().unique(),
    slug: text("slug").notNull().unique(),
    usage_count: integer("usage_count").default(0),
    created_at: timestamp("created_at", { withTimezone: true }).defaultNow(),
    updated_at: timestamp("updated_at", { withTimezone: true }).defaultNow()
}); 