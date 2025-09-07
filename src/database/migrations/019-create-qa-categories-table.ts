import { pgTable, uuid, text, timestamp } from "drizzle-orm/pg-core";

export const QACategoriesTable = pgTable("qa_categories", {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").unique().notNull(),
    slug: text("slug").unique().notNull(),
    created_at: timestamp("created_at", { withTimezone: true }).defaultNow(),
    updated_at: timestamp("updated_at", { withTimezone: true }).defaultNow()
}); 