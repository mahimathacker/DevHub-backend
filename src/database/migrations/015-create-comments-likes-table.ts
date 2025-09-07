import { serial, pgTable, integer, timestamp, uuid, pgSchema } from "drizzle-orm/pg-core";
import { CommentsTable } from "./013-create-comments-table";
import { users } from "./001-create-hackathons-blockchain-table";

export const CommentsLikesTable = pgTable("comments_likes", {
    id: serial("id").primaryKey(),
    user_id: uuid("user_id").references(() => users.id),
    comment_id: integer("comment_id").references(() => CommentsTable.id),
    created_at: timestamp("created_at", { withTimezone: true }).defaultNow(),
    updated_at: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});
