import { z } from "zod";

export const jobSchema = z.object({
    id: z.number(),
    title: z.string(),
    company_name: z.string(),
    company_site: z.string().nullable(),
    company_logo: z.string().nullable(),
    location: z.string(),
    salary_range: z.string().nullable(),
    apply_url: z.string().url(),
    job_summary: z.string().nullable(),
    requirements: z.string().nullable(),
    responsibilities: z.string().nullable(),
    job_type: z.string().nullable(),
    category: z.string(),
    tags: z.array(z.string()).default([]),
    created_at: z.coerce.date(),
    updated_at: z.coerce.date()
});

type Job = z.infer<typeof jobSchema>;

export type PaginatedApiResponse = {
    data: Job[];
    limit: number;
    hasMore: boolean;
    nextCursor: string | null;
} | {
    error: string;
    message: string;
};

export type ApiResponse = {
    data: Job[];
} | {
    error: string;
    message: string;
};