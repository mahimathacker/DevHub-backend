import { pgTable, uuid, text, timestamp, boolean, integer, jsonb } from "drizzle-orm/pg-core";
import { QACategoriesTable } from "./019-create-qa-categories-table";

export const QuestionsTable = pgTable("questions", {
    id: uuid("id").primaryKey().defaultRandom(),
    user_id: text("user_id"),
    title: text("title").notNull(),
    slug: text("slug").unique().notNull(),
    description: text("description"),
    images: jsonb("images").default('[]'),
    categoryId: uuid("category_id").references(() => QACategoriesTable.id, { onDelete: 'set null' }),
    status: text("status").default('open'),
    viewCount: integer("view_count").default(0),
    votes: jsonb("votes").default('{}'),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow()
}); 