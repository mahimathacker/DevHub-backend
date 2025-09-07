import { pgTable, bigint, varchar, integer, text, jsonb, timestamp, uuid, pgSchema } from "drizzle-orm/pg-core";
import { sql } from 'drizzle-orm'
import { CategoryTable } from './002-create-categories-table';
import { HackathonStatusTable } from './004-create-hackathon-status-table';
import { LocationsTable } from "./003-create-locations";

export const HackathonBlockchainTable = pgTable("hackathon_blockchain", {
    id: bigint('id', { mode: 'number' })
        .primaryKey()
        .default(sql`nextval('hackathon_blockchain_id_seq')`),
    hackathon_url: varchar("hackathon_url").notNull().unique(),
    title: varchar("title", { length: 255 }).notNull(),
    location: varchar("location", { length: 255 }).notNull(),
    category_id: integer("category_id").references(() => CategoryTable.id),
    location_id: integer("location_id").references(() => LocationsTable.id),
    status_id: integer("status_id").references(() => HackathonStatusTable.id),
    description: text("description"),
    thumbnail_url: varchar("thumbnail_url", { length: 512 }),
    start_date: timestamp("start_date", { withTimezone: true }).notNull(),
    end_date: timestamp("end_date", { withTimezone: true }).notNull(),
    extended_date: timestamp("extended_date", { withTimezone: true }),
    submission_periods: varchar("submission_periods", { length: 255 }).notNull(),
    schedule: jsonb("schedule"),
    total_prize: integer("total_prize"),
    organizer_name: varchar("organizer_name", { length: 255 }),
    price_list: jsonb("price_list"),
    category_tags: jsonb("category_tags"),
    judges: jsonb("judges"),
    created_at: timestamp("created_at", { withTimezone: true }).defaultNow(),
    updated_at: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});

const authSchema = pgSchema("auth");

export const users = authSchema.table("users", {
    id: uuid("id").primaryKey(),
    email: varchar("email", { length: 255 }).notNull().unique(),
    email_confirmed_at: timestamp("email_confirmed_at", {
        withTimezone: true,
    }),
    raw_user_meta_data: jsonb("raw_user_meta_data"),
    created_at: timestamp("created_at", { withTimezone: true }).defaultNow(),
    updated_at: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});
