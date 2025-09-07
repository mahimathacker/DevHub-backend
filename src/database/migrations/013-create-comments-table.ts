import { pgTable, serial, text, timestamp, uuid, integer, boolean } from "drizzle-orm/pg-core";
import { ModulesTypesTable } from "./014-create-modules-types-table";
import { users } from "./001-create-hackathons-blockchain-table";

export const CommentsTable = pgTable("comments", {
    id: serial("id").primaryKey(),
    user_id: uuid("user_id").references(() => users.id),
    module_type_id: integer("module_type_id").notNull().references(() => ModulesTypesTable.id),
    record_id: integer("record_id").notNull(),
    parent_id: integer("parent_id").references((): any => CommentsTable.id),
    content: text("content").notNull(),
    is_deleted: boolean("is_deleted").default(false),
    created_at: timestamp("created_at", { withTimezone: true }).defaultNow(),
    updated_at: timestamp("updated_at", { withTimezone: true }).defaultNow(),


})