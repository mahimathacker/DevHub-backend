import postgres from "postgres";
import { env } from "../utils/env";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import { drizzle } from "drizzle-orm/postgres-js";
import { schema } from "./schema";

const migrationClient = postgres(env.DB_URL_DEV, { max: 1 });

async function main() {
    await migrate(drizzle(migrationClient, { schema: schema }), {
        migrationsFolder: "./migrations",
    });
}

main();
