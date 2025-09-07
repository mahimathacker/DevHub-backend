import { z } from "zod";

// Helper function to parse date or return null
const parseDate = (val: string | null | undefined): Date | null => {
    if (!val || val === "N/A") return null;
    const date = new Date(val);
    return isNaN(date.getTime()) ? null : date;
};

// Custom date schema that handles "N/A" and invalid dates
const flexibleDate = z.string()
    .transform(val => parseDate(val))
    .nullable();

export const hackathonSchema = z.object({
    id: z.number(),
    hackathon_url: z.string().url(),
    title: z.string().optional(),
    location: z.string().optional(),
    category_id: z.number().nullable(),
    location_id: z.number().nullable(),
    status_id: z.number().nullable(),
    description: z.string().nullable(),
    thumbnail_url: z.string().nullable(),
    start_date: z.coerce.date().nullable(),
    end_date: z.coerce.date().nullable(),
    extended_date: z.coerce.date().nullable(),
    submission_periods: z.string().optional(),
    schedule: z.array(z.object({
        date: flexibleDate,
        events: z.array(z.object({
            title: z.string().nullable(),
            timestamp: flexibleDate,
            display_time: flexibleDate,
        })).default([]),
        display_date: flexibleDate,
    })).default([]).optional(),
    total_prize: z.number().int().min(0).nullable(),
    organizer_name: z.string().nullable(),
    price_list: z.array(z.object({
        title: z.string(),
        items: z.array(z.string()).default([])
    })).default([]).optional(),
    category_tags: z.array(z.string()).default([]).optional(),
    judges: z.array(z.object({
        name: z.string(),
        title: z.string().optional()
    })).default([]).optional(),
    created_at: z.coerce.date(),
    updated_at: z.coerce.date()
});

// Define the base type from Zod schema
type BaseHackathon = z.infer<typeof hackathonSchema>;

// Define the API response type
export type Hackathon = Omit<BaseHackathon, 'start_date' | 'end_date' | 'extended_date' | 'created_at' | 'updated_at'> & {
    start_date: Date | null;
    end_date: Date | null;
    extended_date: Date | null;
    created_at: Date;
    updated_at: Date;
};

export type PaginatedApiResponse = {
    data: Hackathon[];
    limit: number;
    hasMore: boolean;
    nextCursor: string | null;
} | {
    error: string;
    message: string;
};

export type ApiResponse = {
    data: Hackathon[];
} | {
    error: string;
    message: string;
};
