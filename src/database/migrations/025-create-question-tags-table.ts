import { pgTable, uuid, timestamp } from "drizzle-orm/pg-core";
import { QuestionsTable } from "./020-create-questions-table";
import { TagsTable } from "./024-create-tags-table";

export const QuestionTagsTable = pgTable("question_tags", {
    id: uuid("id").primaryKey().defaultRandom(),
    question_id: uuid("question_id").references(() => QuestionsTable.id, { onDelete: 'cascade' }).notNull(),
    tag_id: uuid("tag_id").references(() => TagsTable.id, { onDelete: 'cascade' }).notNull(),
    created_at: timestamp("created_at", { withTimezone: true }).defaultNow()
}); 