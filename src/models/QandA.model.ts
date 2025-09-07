import { z } from "zod";

// Base schemas for database tables
export const categorySchema = z.object({
    id: z.string().uuid(),
    name: z.string(),
    slug: z.string(),
    created_at: z.coerce.date().nullable(),
    updated_at: z.coerce.date().nullable()
});

export const tagSchema = z.object({
    id: z.string().uuid(),
    name: z.string(),
    slug: z.string(),
    usage_count: z.number().default(0),
    created_at: z.coerce.date().nullable(),
    updated_at: z.coerce.date().nullable()
});

export const questionSchema = z.object({
    id: z.string().uuid(),
    title: z.string(),
    description: z.string().nullable(),
    slug: z.string(),
    images: z.array(z.string()).nullable(),
    user_id: z.string().nullable(),
    categoryId: z.string().uuid().nullable(),
    status: z.string().nullable(),
    viewCount: z.number().nullable(),
    votes: z.record(z.string(), z.enum(['upvote', 'downvote'])).nullable(),
    tags: z.array(tagSchema).optional(),
    createdAt: z.coerce.date().nullable(),
    updatedAt: z.coerce.date().nullable()
});

export const answerSchema = z.object({
    id: z.string().uuid(),
    description: z.string().nullable(),
    images: z.array(z.string()).nullable(),
    question_id: z.string().uuid(),
    user_id: z.string().nullable(),
    createdAt: z.coerce.date().nullable(),
    updatedAt: z.coerce.date().nullable(),
    votes: z.record(z.string(), z.enum(['upvote', 'downvote'])).nullable(),
    isBest: z.boolean().nullable(),
    viewCount: z.number().nullable()
});

// Input schemas for API requests
export const createCategoryInputSchema = z.object({
    name: z.string().min(1, 'Name is required'), 
    slug: z.string().min(1, 'Slug is required')
});

export const updateCategoryInputSchema = z.object({
    name: z.string().min(1, 'Name is required').optional(), 
    slug: z.string().min(1, 'Slug is required').optional()
});

export const createQuestionInputSchema = z.object({
    title: z.string().min(5, 'Title must be at least 5 characters'),
    description: z.string().min(10, 'Description must be at least 10 characters'),
    category_id: z.string().uuid('Invalid category ID'),
    tags: z.array(z.string()).optional(),
    images: z.array(z.string()).optional(),
    status: z.string().optional()
});

export const updateQuestionInputSchema = z.object({
    title: z.string().min(5, 'Title must be at least 5 characters').optional(),
    description: z.string().min(10, 'Description must be at least 10 characters').optional(),
    category_id: z.string().uuid('Invalid category ID').optional(),
    tags: z.array(z.string()).optional(),
    images: z.array(z.string()).optional(),
    status: z.string().optional()
});

export const createAnswerInputSchema = z.object({
    description: z.string().min(10, 'Description must be at least 10 characters'),
    question_id: z.string().uuid('Invalid question ID'),
    images: z.array(z.string()).optional()
});

export const updateAnswerInputSchema = z.object({
    description: z.string().min(10, 'Description must be at least 10 characters').optional(),
    images: z.array(z.string()).optional(),
    is_best: z.boolean().optional()
});

// Vote schemas
export const voteTypeSchema = z.enum(['upvote', 'downvote']);
export const votesObjectSchema = z.record(z.string(), voteTypeSchema);

// API Response schemas
export const paginatedResponseSchema = <T extends z.ZodTypeAny>(dataSchema: T) => 
  z.object({
    data: z.array(dataSchema),
    currentPage: z.number(),
    limit: z.number(),
    total: z.number().optional()
  });

export const errorResponseSchema = z.object({
  error: z.string()
});

export const paginationSchema = z.object({
  total: z.number(),
  page: z.number(),
  limit: z.number(),
  pages: z.number()
});

// Type exports using z.infer
export type Category = z.infer<typeof categorySchema>;
export type Question = z.infer<typeof questionSchema>;
export type Answer = z.infer<typeof answerSchema>;
export type Tag = z.infer<typeof tagSchema>;
export type CreateCategoryInput = z.infer<typeof createCategoryInputSchema>;
export type UpdateCategoryInput = z.infer<typeof updateCategoryInputSchema>;
export type CreateQuestionInput = z.infer<typeof createQuestionInputSchema>;
export type UpdateQuestionInput = z.infer<typeof updateQuestionInputSchema>;
export type CreateAnswerInput = z.infer<typeof createAnswerInputSchema>;
export type UpdateAnswerInput = z.infer<typeof updateAnswerInputSchema>;
export type VoteType = z.infer<typeof voteTypeSchema>;
export type VotesObject = z.infer<typeof votesObjectSchema>;