import { drizzle, PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { schema } from "./schema";
import { env } from "../utils/env";

const connectionString = env.DB_URL_DEV;

const client = postgres(connectionString, { prepare: false });

export const db = drizzle(client, { schema: schema, logger: true });

export async function checkConnection() {
    try {
        await db.query.hackathonBlockchain.findFirst();
        console.log("Connected to the database");
        return true;
    } catch (error) {
        console.error("Error connecting to the database:", error);
        return false;
    }
}
