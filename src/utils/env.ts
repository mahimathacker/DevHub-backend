import { z } from "zod";
import dotenv from "dotenv";
dotenv.config();

const envSchema = z.object({
    NODE_ENV: z
        .enum(["development", "production", "test"])
        .default("development"),
    PORT: z.coerce.number().default(5051),
    DB_URL_DEV: z.string(),
    DB_URL_PROD: z.string(),
    GOOGLE_CLIENT_ID: z.string(),
    // CLIENT_SECRET: z.string(),
    PROJECT_ID: z.string(),
    SPREADSHEET_ID: z.string(),
    SHEET_RANGE: z.string(),
    SUPABASE_URL: z.string(),
    SUPABASE_KEY: z.string(),
    SERVICE_ROLE: z.string(),
    GOOGLE_CLIENT_EMAIL: z.string(),
    PRIVATE_KEY: z.string(),
    FRONTEND_URL: z.string(),
    AWS_ACCESS_KEY: z.string(),
    AWS_SECRET_KEY: z.string(),
    AWS_BUCKET_NAME: z.string(),
    AWS_REGION: z.string(),
    API_URL: z.string()
});

export const env = envSchema.parse(process.env);
