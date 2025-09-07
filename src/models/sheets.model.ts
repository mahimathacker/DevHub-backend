import { z } from 'zod';

const learningResourceSchema = z.object({
  title: z.string(),
  description: z.string(),
  url: z.string().url(),
  image_url: z.string().url(),
  platform: z.string(),
  content_by: z.string(),
  language_id: z.number().int(),
  type_id: z.number().int(),
  tags: z.array(z.string()),
  price_id: z.number().int(),
  difficulty_level_id: z.number().int(),
  language: z.string().optional(),
  type_name: z.string().optional(),
  price_type: z.string().optional(),
  difficulty_level: z.string().optional(),
  additional_info: z.string().optional(),
  category_id: z.number().int(),
});

export { learningResourceSchema };

