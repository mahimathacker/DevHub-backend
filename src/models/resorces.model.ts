import { z } from "zod";

export const resourceSchema = z.object({
    id: z.number(),
    title: z.string(),
    description: z.string(),
    url: z.string().url(),
    image_url: z.string().url(),
    platform: z.string(),
    content_by: z.string(),
    language_id: z.number(),
    type_id: z.number(),
    language: z.string().nullable(),
    type_name: z.string().nullable(),
    price_type: z.string().nullable(),
    difficulty_level: z.string().nullable(),
    tags: z.array(z.string()),
    price_id: z.number(),
    category_id: z.number(),
    difficulty_level_id: z.number(),
    additional_info: z.string(),
    created_at: z.coerce.date(),
    updated_at: z.coerce.date()
})

type Resource = z.infer<typeof resourceSchema>

export type PaginatedApiResponse = {
    data: Resource[];
    limit: number;
    hasMore: boolean;
    nextCursor: string | null;
} | {
    error: string;
    message: string;
}

export type ApiResponse = {
    data: Resource[];
} | {
    error: string;
    message: string;
}

