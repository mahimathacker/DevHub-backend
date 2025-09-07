import { z } from 'zod';

export const createQuestionSchema = z.object({
  body: z.object({
    title: z.string().min(5, 'Title must be at least 5 characters long').max(200, 'Title must be less than 200 characters'),
    description: z.string().min(10, 'Description must be at least 10 characters long'),
    images: z.array(z.string().url('Invalid image URL')).optional(),
    slug: z.string().min(5, 'Slug must be at least 5 characters long').max(200, 'Slug must be less than 200 characters').optional(),
    category_id: z.string().uuid('Invalid category ID format')
  })
});

export const updateQuestionSchema = z.object({
  body: z.object({
    title: z.string().min(5, 'Title must be at least 5 characters long').max(200, 'Title must be less than 200 characters').optional(),
    description: z.string().min(10, 'Description must be at least 10 characters long').optional(),
    images: z.array(z.string().url('Invalid image URL')).optional(),
    slug: z.string().min(5, 'Slug must be at least 5 characters long').max(200, 'Slug must be less than 200 characters').optional(),
    category_id: z.string().uuid('Invalid category ID format').optional(),
    is_solved: z.boolean().optional()
  }),
  params: z.object({
    id: z.string().uuid('Invalid question ID format')
  })
});

export const questionVoteSchema = z.object({
  body: z.object({
    vote: z.enum(['up', 'down'], {
      errorMap: () => ({ message: 'Vote must be either "up" or "down"' })
    })
  }),
  params: z.object({
    id: z.string().uuid('Invalid question ID format')
  })
});

export const searchQuestionsSchema = z.object({
  query: z.object({
    query: z.string().optional(),
    categories: z.union([
      z.string().uuid('Invalid category ID format'),
      z.array(z.string().uuid('Invalid category ID format'))
    ]).optional(),
    sort: z.enum([
      'relevance',
      'latest',
      'newest',
      'oldest',
      'highest_votes',
      'popular',
      'most_answers'
    ]).default('relevance'),
    page: z.string().regex(/^\d+$/).transform(Number).default('1'),
    limit: z.string().regex(/^\d+$/).transform(Number).default('10')
  })
}); 