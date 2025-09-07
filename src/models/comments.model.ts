import { z } from "zod";

export const commentsSchema = z.object({
    id: z.number(),
    user_id: z.string(),
    module_type_id: z.number(),
    record_id: z.number(),
    parent_id: z.number().optional(),
    content: z.string(),
    created_at: z.coerce.date(),
    updated_at: z.coerce.date(),
})

export type Comments = z.infer<typeof commentsSchema>;

export const commentInputSchema = z.object({
    module_type_id: z.preprocess((val) => Number(val), z.number()),
    record_id: z.preprocess((val) => Number(val), z.number()),
    content: z.string().min(1),
    parent_id: z.number().optional()
});