import { pgTable, uuid, text, timestamp, boolean, integer, jsonb } from "drizzle-orm/pg-core";
import { QuestionsTable } from "./020-create-questions-table";

export const AnswersTable = pgTable("answers", {
    id: uuid("id").primaryKey().defaultRandom(),
    question_id: uuid("question_id").references(() => QuestionsTable.id, { onDelete: 'cascade' }),
    user_id: text("user_id"),
    description: text("description"),
    images: jsonb("images").default('[]'),
    votes: jsonb("votes").default('{}'),
    isBest: boolean("is_best").default(false),
    viewCount: integer("view_count").default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow()
}); 