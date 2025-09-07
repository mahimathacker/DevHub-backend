import { pgTable, bigint, varchar, text, timestamp, integer } from "drizzle-orm/pg-core"
import { sql } from "drizzle-orm"
import { LanguagesTable } from "./009-create-languages-table"
import { PriceTable } from "./010-create-price-table"
import { DifficultyLevelTable } from "./011-create-difficulty-level-table"
import { ResourcesTypesTable } from "./012-create-resources-types-table"
import { CategoryTable } from "./002-create-categories-table"
export const LearningResourcesTable = pgTable("learning_resources", {
    id: bigint('id', { mode: 'number' })
        .primaryKey()
        .default(sql`nextval('learning_resources_id_sequence')`),
    title: varchar("title").notNull(),
    description: text("description"),
    url: varchar("url").notNull().unique(),
    image_url: varchar("image_url"),
    platform: varchar("platform").notNull(),
    content_by: varchar("content_by").notNull(),
    language: varchar("language"),
    type_name: varchar("type_name"),
    price_type: varchar("price_type"),
    difficulty_level: varchar("difficulty_level"),
    language_id: integer("language_id").references(() => LanguagesTable.id),
    type_id: integer("type_id").references(() => ResourcesTypesTable.id),
    tags: text("tags").array(),
    price_id: integer("price_id").references(() => PriceTable.id),
    category_id: integer("category_id").references(() => CategoryTable.id),
    difficulty_level_id: integer("difficulty_level_id").references(() => DifficultyLevelTable.id),
    additional_info: text("additional_info"),
    created_at: timestamp("created_at").defaultNow(),
    updated_at: timestamp("updated_at").defaultNow(),
})