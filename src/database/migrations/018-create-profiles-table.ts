import { pgTable, uuid, text, timestamp } from "drizzle-orm/pg-core";

export const ProfilesTable = pgTable("profiles", {
    id: uuid("id").primaryKey().defaultRandom(),
    user_id: text("user_id").unique(),
    username: text("username").unique(),
    display_name: text("display_name"),
    bio: text("bio"),
    email: text("email").unique(),
    avatarUrl: text("avatar_url"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow()
});