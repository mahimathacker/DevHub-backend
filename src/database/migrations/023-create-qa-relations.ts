import { relations } from "drizzle-orm";
import { QuestionsTable } from "./020-create-questions-table";
import { AnswersTable } from "./021-create-answers-table"; 
import { QACategoriesTable } from "./019-create-qa-categories-table";

// Define relations
export const questionsRelations = relations(QuestionsTable, ({ many }) => ({
    answers: many(AnswersTable)
}));

export const answersRelations = relations(AnswersTable, ({ one }) => ({
    question: one(QuestionsTable, {
        fields: [AnswersTable.question_id],
        references: [QuestionsTable.id]
    })
})); 

// Add category relations
export const qaCategoriesRelations = relations(QACategoriesTable, ({ many }) => ({
    questions: many(QuestionsTable)
})); 