import { defineConfig } from "drizzle-kit";
import { env } from "./src/utils/env";
export default defineConfig({
    schema: "./src/database/migrations/*",
    out: "./src/drizzle",
    dialect: "postgresql",
    dbCredentials: { url: env.DB_URL_DEV },
    verbose: true,
    strict: true,
});

