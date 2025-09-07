import { Request, Response } from 'express';
import { db } from '../database';
import { schema } from '../database/schema';
import { eq, and, desc, asc, like, sql, inArray } from 'drizzle-orm';
import { createQuestionInputSchema, updateQuestionInputSchema, questionSchema } from '../models/QandA.model';
import { ApiResponse, Question } from '../types';
import { generateSlugByTitle } from '../utils/constants';
import { uploadToS3Stream, uploadMultipleImagesToS3 } from './upload-image.handler';
import { users } from '../database/migrations/001-create-hackathons-blockchain-table';
import { createOrGetTags, removeTagsFromQuestion } from './tags.handler';

export const createQuestion = async (
  req: Request,
  res: Response<ApiResponse<Question>>
) => {
  try {
    const parseResult = createQuestionInputSchema.safeParse(req.body);
    if (!parseResult.success) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        error: parseResult.error.format()
      });
    }

    const { title, description, category_id, tags = [], status = 'open' } = parseResult.data;
    const user_id = req.user?.id;

    if (!user_id) {
      return res.status(401).json({
        success: false,
        message: 'Unauthorized'
      });
    }

    // Validate status
    if (status && !['open', 'closed', 'pending'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid status value. Must be one of: open, closed, pending'
      });
    }

    // Handle image uploads
    let imageUrls: string[] = [];
    if (req.files && Array.isArray(req.files) && req.files.length > 0) {
      try {
        imageUrls = await uploadMultipleImagesToS3(req.files, user_id, 'questions');
      } catch (uploadError) {
        console.error('Error uploading images:', uploadError);
        return res.status(500).json({
          success: false,
          message: 'Error uploading images'
        });
      }
    }

    const slug = generateSlugByTitle(title);

    // Check if slug already exists
    const existingQuestion = await db
      .select()
      .from(schema.questions)
      .where(eq(schema.questions.slug, slug))
      .limit(1);

    if (existingQuestion.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'A question with this title already exists'
      });
    }

    const [newQuestion] = await db
      .insert(schema.questions)
      .values({
        title,
        description,
        slug,
        images: imageUrls as any,
        user_id: user_id,
        categoryId: category_id,
        status,
        votes: {} as any,
        viewCount: 0
      })
      .returning();

    // Handle tags
    if (tags && tags.length > 0) {
      // Validate tags before processing
      const validTags = tags.filter(tag => {
        const trimmedTag = tag.trim();
        const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
        if (uuidRegex.test(trimmedTag)) {
          console.warn(`Invalid tag (UUID detected): ${trimmedTag}`);
          return false;
        }
        if (trimmedTag.length < 2 || trimmedTag.length > 50) {
          console.warn(`Invalid tag (length): ${trimmedTag}`);
          return false;
        }
        if (!/^[a-zA-Z0-9\s\-_]+$/.test(trimmedTag)) {
          console.warn(`Invalid tag (invalid characters): ${trimmedTag}`);
          return false;
        }
        return true;
      });

      if (validTags.length !== tags.length) {
        console.warn(`Some tags were invalid and will be skipped. Valid: ${validTags.length}, Total: ${tags.length}`);
      }

      const tagIds = await createOrGetTags(validTags);
      
      // Create question-tag relationships
      if (tagIds.length > 0) {
        await db
          .insert(schema.questionTags)
          .values(
            tagIds.map(tagId => ({
              question_id: newQuestion.id,
              tag_id: tagId
            }))
          );
      }
    }

    return res.status(201).json({
      success: true,
      message: 'Question created successfully',
      data: newQuestion as Question
    });
  } catch (error) {
    console.error('Create question error:', error);
    return res.status(500).json({
      success: false,
      message: 'An error occurred while creating the question'
    });
  }
};

export const getQuestions = async (
  req: Request,
  res: Response<ApiResponse<Question[]>>
) => {
  try {
    const { 
      category_id, 
      categoryId,
      user_id, 
      search, 
      tags,
      status,
      sort = 'latest', 
      page = '1', 
      limit = '10' 
    } = req.query;
    
    // Handle different possible parameter names for category
    const categoryFilter = category_id || categoryId;
    
    // Parse pagination parameters
    const pageNumber = parseInt(page as string) || 1;
    const pageSize = parseInt(limit as string) || 10;
    const offset = (pageNumber - 1) * pageSize;
    
    // Build query conditions
    const conditions = [];
    
    if (categoryFilter) {
      conditions.push(eq(schema.questions.categoryId, categoryFilter as string));
    }
    
    if (user_id) {
      conditions.push(eq(schema.questions.user_id, user_id as string));
    }
    
    if (search) {
      conditions.push(
        sql`(${schema.questions.title} ILIKE ${`%${search}%`} OR ${schema.questions.description} ILIKE ${`%${search}%`})`
      );
    }

    if (status) {
      conditions.push(eq(schema.questions.status, status as string));
    }

    // Handle tag filtering - we'll process this separately
    let tagFilteredQuestionIds: string[] | null = null;
    if (tags) {
      const tagSlugs = Array.isArray(tags) ? tags : [tags];
      // Get question IDs that have the specified tags
      const questionsWithTags = await db
        .select({ question_id: schema.questionTags.question_id })
        .from(schema.questionTags)
        .leftJoin(schema.tags, eq(schema.questionTags.tag_id, schema.tags.id))
        .where(inArray(schema.tags.slug, tagSlugs as string[]));
      
      tagFilteredQuestionIds = questionsWithTags.map(q => q.question_id);
      
      if (tagFilteredQuestionIds.length > 0) {
        conditions.push(inArray(schema.questions.id, tagFilteredQuestionIds));
      } else {
        // If no questions found with tags, return empty result
        conditions.push(sql`1 = 0`);
      }
    }

    // Build the query with user data
    let baseQuery = db
      .select({
        id: schema.questions.id,
        user_id: schema.questions.user_id,
        title: schema.questions.title,
        slug: schema.questions.slug,
        description: schema.questions.description,
        images: schema.questions.images,
        categoryId: schema.questions.categoryId,
        status: schema.questions.status,
        viewCount: schema.questions.viewCount,
        votes: schema.questions.votes,
        createdAt: schema.questions.createdAt,
        updatedAt: schema.questions.updatedAt,

        answerCount: sql<number>`(
          SELECT COUNT(*) 
          FROM ${schema.answers} 
          WHERE ${schema.answers.question_id} = ${schema.questions.id}
        )`.as('answerCount'),
        // User data
        user_name: sql`(${users.raw_user_meta_data} ->> 'name')`.as('user_name'),
        username: sql`(${users.raw_user_meta_data} ->> 'username')`.as('username'),
        user_avatar: sql`(${users.raw_user_meta_data} ->> 'avatar_url')`.as('user_avatar'),
        user_email: users.email,
        // Category data
        category_name: schema.qaCategories.name,
        category_slug: schema.qaCategories.slug
      })
      .from(schema.questions)
      .leftJoin(users, eq(sql`${schema.questions.user_id}::uuid`, users.id))
      .leftJoin(schema.qaCategories, eq(schema.questions.categoryId, schema.qaCategories.id))
      .where(conditions.length > 0 ? and(...conditions) : undefined);

    // Apply sorting
    let query;
    switch (sort) {
      case 'oldest':
        query = baseQuery.orderBy(asc(schema.questions.createdAt));
        break;
      case 'highest_votes':
        // Note: This is a simplification - sorting by JSONB vote count is more complex
        query = baseQuery.orderBy(desc(schema.questions.votes));
        break;
      case 'popular':
        query = baseQuery.orderBy(desc(schema.questions.viewCount));
        break;
      case 'latest':
      default:
        query = baseQuery.orderBy(desc(schema.questions.createdAt));
        break;
    }

    // Get total count for pagination
    const countQuery = db
      .select({ count: sql<number>`count(*)` })
      .from(schema.questions)
      .where(conditions.length > 0 ? and(...conditions) : undefined);
    
    const [{ count }] = await countQuery;

    // Apply pagination
    const questions = await query.limit(pageSize).offset(offset);

    // Get tags for all questions
    const questionIds = questions.map(q => q.id);
    const questionTags = questionIds.length > 0 ? await db
      .select({
        question_id: schema.questionTags.question_id,
        tag_id: schema.questionTags.tag_id,
        tag_name: schema.tags.name,
        tag_slug: schema.tags.slug
      })
      .from(schema.questionTags)
      .leftJoin(schema.tags, eq(schema.questionTags.tag_id, schema.tags.id))
      .where(inArray(schema.questionTags.question_id, questionIds)) : [];

    // Group tags by question
    const tagsByQuestion = questionTags.reduce((acc, qt) => {
      if (!acc[qt.question_id]) {
        acc[qt.question_id] = [];
      }
      acc[qt.question_id].push({
        id: qt.tag_id,
        name: qt.tag_name,
        slug: qt.tag_slug
      });
      return acc;
    }, {} as Record<string, any[]>);

    // Calculate vote count for each question and format user data
    const questionsWithVoteCounts = questions.map(question => {
      const voteCount = calculateVoteTotal(question.votes as Record<string, 'upvote' | 'downvote'> || {});
      const { user_name, username, user_avatar, user_email, category_name, answerCount, category_slug, ...questionData } = question;
      return { 
        ...questionData, 
        voteCount,
        answerCount,
        tags: tagsByQuestion[question.id] || [],
        category: question.categoryId ? {
          id: question.categoryId,
          name: category_name,
          slug: category_slug
        } : null,
        user: {
          id: question.user_id,
          name: user_name,
          username: username,
          avatar_url: user_avatar,
          email: user_email
        }
      } as Question & { 
        voteCount: number;
        answerCount: number;
        tags: any[];
        category: {
          id: string;
          name: string | null;
          slug: string | null;
        } | null;
        user: {
          id: string;
          name: string | null;
          username: string | null;
          avatar_url: string | null;
          email: string | null;
        };
      };
    });
    return res.status(200).json({
      success: true,
      message: 'Questions retrieved successfully',
      data: questionsWithVoteCounts,
      pagination: {
        total: count,
        page: pageNumber,
        limit: pageSize,
        pages: Math.ceil(count / pageSize)
      }
    });
  } catch (error) {
    console.error('Get questions error:', error);
    return res.status(500).json({
      success: false,
      message: 'An error occurred while retrieving questions'
    });
  }
};

export const getQuestionBySlug = async (
  req: Request<{ slug: string }>,
  res: Response<ApiResponse<Question>>
) => {
  try {
    const { slug } = req.params;

    const question = await db
      .select({
        id: schema.questions.id,
        user_id: schema.questions.user_id,
        title: schema.questions.title,
        slug: schema.questions.slug,
        description: schema.questions.description,
        images: schema.questions.images,
        categoryId: schema.questions.categoryId,
        status: schema.questions.status,
        viewCount: schema.questions.viewCount,
        votes: schema.questions.votes,
        createdAt: schema.questions.createdAt,
        updatedAt: schema.questions.updatedAt,
        answerCount: sql<number>`(
          SELECT COUNT(*) 
          FROM ${schema.answers} 
          WHERE ${schema.answers.question_id} = ${schema.questions.id}
        )`.as('answerCount'),
        // User data
        user_name: sql`(${users.raw_user_meta_data} ->> 'name')`.as('user_name'),
        username: sql`(${users.raw_user_meta_data} ->> 'username')`.as('username'),
        user_avatar: sql`(${users.raw_user_meta_data} ->> 'avatar_url')`.as('user_avatar'),
        user_email: users.email,
        // Category data
        category_name: schema.qaCategories.name,
        category_slug: schema.qaCategories.slug
      })
      .from(schema.questions)
      .leftJoin(users, eq(sql`${schema.questions.user_id}::uuid`, users.id))
      .leftJoin(schema.qaCategories, eq(schema.questions.categoryId, schema.qaCategories.id))
      .where(eq(schema.questions.slug, slug))
      .limit(1);

    if (question.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Question not found'
      });
    }

    // Increment view count
    await db
      .update(schema.questions)
      .set({ viewCount: sql`${schema.questions.viewCount} + 1` })
      .where(eq(schema.questions.id, question[0].id));

    // Get tags for the question
    const questionTags = await db
      .select({
        tag_id: schema.questionTags.tag_id,
        tag_name: schema.tags.name,
        tag_slug: schema.tags.slug
      })
      .from(schema.questionTags)
      .leftJoin(schema.tags, eq(schema.questionTags.tag_id, schema.tags.id))
      .where(eq(schema.questionTags.question_id, question[0].id));

    const tags = questionTags.map(qt => ({
      id: qt.tag_id,
      name: qt.tag_name,
      slug: qt.tag_slug
    }));

    // Calculate vote count and format user data
    const voteCount = calculateVoteTotal(question[0].votes as Record<string, 'upvote' | 'downvote'> || {});
    const { user_name, username, user_avatar, user_email, category_name, answerCount, category_slug, ...questionData } = question[0];
    
    const questionWithVoteCount = { 
      ...questionData, 
      voteCount,
      answerCount,
      tags,
      category: question[0].categoryId ? {
        id: question[0].categoryId,
        name: category_name,
        slug: category_slug
      } : null,
      user: {
        id: question[0].user_id,
        name: user_name,
        username: username,
        avatar_url: user_avatar,
        email: user_email
      }
    } as Question & { 
      voteCount: number;
      answerCount: number;
      tags: any[];
      category: {
        id: string;
        name: string | null;
        slug: string | null;
      } | null;
      user: {
        id: string;
        name: string | null;
        username: string | null;
        avatar_url: string | null;
        email: string | null;
      };
    };

    return res.status(200).json({
      success: true,
      message: 'Question retrieved successfully',
      data: questionWithVoteCount
    });
  } catch (error) {
    console.error('Get question error:', error);
    return res.status(500).json({
      success: false,
      message: 'An error occurred while retrieving the question'
    });
  }
};

export const getQuestion = async (
  req: Request<{ id: string }>,
  res: Response<ApiResponse<Question>>
) => {
  try {
    const { id } = req.params;
    
    // Validate UUID using the model schema
    const idValidation = questionSchema.shape.id.safeParse(id);
    if (!idValidation.success) {
      return res.status(400).json({
        success: false,
        message: 'Invalid question ID format'
      });
    }

    // Increment view count
    await db
      .update(schema.questions)
      .set({ viewCount: sql`${schema.questions.viewCount} + 1` })
      .where(eq(schema.questions.id, id));

    const question = await db
      .select({
        id: schema.questions.id,
        user_id: schema.questions.user_id,
        title: schema.questions.title,
        slug: schema.questions.slug,
        description: schema.questions.description,
        images: schema.questions.images,
        categoryId: schema.questions.categoryId,
        status: schema.questions.status,
        viewCount: schema.questions.viewCount,
        votes: schema.questions.votes,
        createdAt: schema.questions.createdAt,
        updatedAt: schema.questions.updatedAt,
        answerCount: sql<number>`(
          SELECT COUNT(*) 
          FROM ${schema.answers} 
          WHERE ${schema.answers.question_id} = ${schema.questions.id}
        )`.as('answerCount'),
        // User data
        user_name: sql`(${users.raw_user_meta_data} ->> 'name')`.as('user_name'),
        username: sql`(${users.raw_user_meta_data} ->> 'username')`.as('username'),
        user_avatar: sql`(${users.raw_user_meta_data} ->> 'avatar_url')`.as('user_avatar'),
        user_email: users.email,
        // Category data
        category_name: schema.qaCategories.name,
        category_slug: schema.qaCategories.slug
      })
      .from(schema.questions)
      .leftJoin(users, eq(sql`${schema.questions.user_id}::uuid`, users.id))
      .leftJoin(schema.qaCategories, eq(schema.questions.categoryId, schema.qaCategories.id))
      .where(eq(schema.questions.id, id))
      .limit(1);

    if (question.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Question not found'
      });
    }

    // Get tags for the question
    const questionTags = await db
      .select({
        tag_id: schema.questionTags.tag_id,
        tag_name: schema.tags.name,
        tag_slug: schema.tags.slug
      })
      .from(schema.questionTags)
      .leftJoin(schema.tags, eq(schema.questionTags.tag_id, schema.tags.id))
      .where(eq(schema.questionTags.question_id, question[0].id));

    const tags = questionTags.map(qt => ({
      id: qt.tag_id,
      name: qt.tag_name,
      slug: qt.tag_slug
    }));

    // Calculate vote count and format user data
    const voteCount = calculateVoteTotal(question[0].votes as Record<string, 'upvote' | 'downvote'> || {});
    const { user_name, username, user_avatar, user_email, category_name, answerCount, category_slug, ...questionData } = question[0];
    
    const questionWithVoteCount = { 
      ...questionData, 
      voteCount,
      answerCount,
      tags,
      category: question[0].categoryId ? {
        id: question[0].categoryId,
        name: category_name,
        slug: category_slug
      } : null,
      user: {
        id: question[0].user_id,
        name: user_name,
        username: username,
        avatar_url: user_avatar,
        email: user_email
      }
    } as Question & { 
      voteCount: number;
      answerCount: number;
      tags: any[];
      category: {
        id: string;
        name: string | null;
        slug: string | null;
      } | null;
      user: {
        id: string;
        name: string | null;
        username: string | null;
        avatar_url: string | null;
        email: string | null;
      };
    };

    return res.status(200).json({
      success: true,
      message: 'Question retrieved successfully',
      data: questionWithVoteCount
    });
  } catch (error) {
    console.error('Get question error:', error);
    return res.status(500).json({
      success: false,
      message: 'An error occurred while retrieving the question'
    });
  }
};

export const updateQuestion = async (
  req: Request,
  res: Response<ApiResponse<Question>>
) => {
  try { 
    const { id } = req.params;
    const user_id = req.user?.id;
    
    if (!user_id) {
      return res.status(401).json({
        success: false,
        message: 'Unauthorized'
      });
    }

    const parseResult = updateQuestionInputSchema.safeParse(req.body);
    if (!parseResult.success) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        error: parseResult.error.format()
      });
    }

    const updates = parseResult.data;

    // Check if question exists and user owns it
    const existingQuestion = await db
      .select()
      .from(schema.questions)
      .where(and(
        eq(schema.questions.id, id),
        eq(schema.questions.user_id, user_id)
      ))
      .limit(1);

    if (existingQuestion.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Question not found or you are not authorized to update it'
      });
    }

    // Handle image upload if file is present
    let imageUrls = existingQuestion[0].images as string[] || [];
    if (req.files && Array.isArray(req.files) && req.files.length > 0) {
      try {
        const newImageUrls = await uploadMultipleImagesToS3(req.files, user_id, 'questions');
        imageUrls = [...imageUrls, ...newImageUrls];
      } catch (uploadError) {
        console.error('Error uploading images:', uploadError);
        return res.status(500).json({
          success: false,
          message: 'Error uploading images'
        });
      }
    }

    // Generate new slug if title is being updated
    let slug = existingQuestion[0].slug;
    if (updates.title && updates.title !== existingQuestion[0].title) {
      slug = generateSlugByTitle(updates.title);
      
      // Check if new slug already exists
      const slugExists = await db
        .select()
        .from(schema.questions)
        .where(and(
          eq(schema.questions.slug, slug),
          sql`${schema.questions.id} != ${id}`
        ))
        .limit(1);

      if (slugExists.length > 0) {
        return res.status(400).json({
          success: false,
          message: 'A question with this title already exists'
        });
      }
    }

    const updateData = {
      ...updates,
      images: imageUrls as any,
      slug
    };

    const [updatedQuestion] = await db
      .update(schema.questions)
      .set(updateData)
      .where(eq(schema.questions.id, id))
      .returning();

    // Handle tags update
    if (updates.tags !== undefined) {
      // Get current tags
      const currentTags = await db
        .select({ tag_id: schema.questionTags.tag_id })
        .from(schema.questionTags)
        .where(eq(schema.questionTags.question_id, id));

      const currentTagIds = currentTags.map(t => t.tag_id);

      // Remove old tags
      if (currentTagIds.length > 0) {
        await removeTagsFromQuestion(id, currentTagIds);
      }

      // Add new tags
      if (updates.tags && updates.tags.length > 0) {
        const newTagIds = await createOrGetTags(updates.tags);
        
        if (newTagIds.length > 0) {
          await db
            .insert(schema.questionTags)
            .values(
              newTagIds.map(tagId => ({
                question_id: id,
                tag_id: tagId
              }))
            );
        }
      }
    }

    return res.status(200).json({
      success: true,
      message: 'Question updated successfully',
      data: updatedQuestion as Question
    });
  } catch (error) {
    console.error('Update question error:', error);
    return res.status(500).json({
      success: false,
      message: 'An error occurred while updating the question'
    });
  }
};

export const deleteQuestion = async (
  req: Request,
  res: Response<ApiResponse>
) => {
  try {
    const { id } = req.params;
    const user_id = req.user?.id;

    if (!user_id) {
      return res.status(401).json({
        success: false,
        message: 'Unauthorized'
      });
    }

    // Check if question exists and user owns it
    const question = await db
      .select()
      .from(schema.questions)
      .where(and(
        eq(schema.questions.id, id),
        eq(schema.questions.user_id, user_id)
      ))
      .limit(1);

    if (question.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Question not found or you are not authorized to delete it'
      });
    }

    await db
      .delete(schema.questions)
      .where(eq(schema.questions.id, id));

    return res.status(200).json({
      success: true,
      message: 'Question deleted successfully'
    });
  } catch (error) {
    console.error('Delete question error:', error);
    return res.status(500).json({
      success: false,
      message: 'An error occurred while deleting the question'
    });
  }
};

export const voteQuestion = async (
  req: Request,
  res: Response<ApiResponse<{ voteCount: number }>>
) => {
  try {
    const { id } = req.params; 
    const { vote } = req.body; 
    const user_id = req.user?.id;

    if (!user_id) {
      return res.status(401).json({
        success: false,
        message: 'Unauthorized'
      });
    }

    // Get current question
    const question = await db
      .select()
      .from(schema.questions)
      .where(eq(schema.questions.id, id))
      .limit(1);

    if (question.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Question not found'
      });
    }

    // Handle vote logic
    const currentVotes = question[0].votes as Record<string, 'upvote' | 'downvote'> || {};
    const voteType = vote === 'up' ? 'upvote' : 'downvote';
    
    if (currentVotes[user_id] === voteType) {
      // User is voting the same way again, remove their vote
      delete currentVotes[user_id];
    } else {
      // User is voting differently or for the first time
      currentVotes[user_id] = voteType;
    }

    // Update the votes in the database
    await db
      .update(schema.questions)
      .set({ votes: currentVotes as any })
      .where(eq(schema.questions.id, id));

    // Calculate vote count
    const voteCount = calculateVoteTotal(currentVotes);

    return res.status(200).json({
      success: true,
      message: `Question ${vote === 'up' ? 'upvoted' : 'downvoted'} successfully`,
      data: {
        voteCount
      }
    });
  } catch (error) {
    console.error('Vote question error:', error);
    return res.status(500).json({
      success: false,
      message: 'An error occurred while voting on the question'
    });
  }
};

export const getUserVote = async (
  req: Request,
  res: Response<ApiResponse<{ hasVoted: boolean; voteType?: 'upvote' | 'downvote'; voteCount: number }>>
) => {
  try {
    const { id } = req.params; 
    const user_id = req.user?.id;

    if (!user_id) {
      return res.status(401).json({
        success: false,
        message: 'Unauthorized'
      });
    }

    // Get the question with votes
    const question = await db
      .select()
      .from(schema.questions)
      .where(eq(schema.questions.id, id))
      .limit(1);

    if (question.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Question not found'
      });
    }

    // Initialize votes object if it doesn't exist
    const votes = question[0].votes as Record<string, 'upvote' | 'downvote'> || {};
    
    // Check if user has voted
    const userVote = votes[user_id];
    const hasVoted = !!userVote;
    const voteCount = calculateVoteTotal(votes);

    return res.status(200).json({
      success: true,
      message: hasVoted ? `User has already voted on this question` : 'User has not voted on this question',
      data: {
        hasVoted,
        voteType: userVote,  
        voteCount
      }
    });
  } catch (error) {
    console.error('Get user vote error:', error);
    return res.status(500).json({
      success: false,
      message: 'An error occurred while checking user vote'
    });
  }
};

// Helper function to calculate vote total
const calculateVoteTotal = (votes: Record<string, 'upvote' | 'downvote'> = {}): number => {
  let count = 0;
  Object.values(votes).forEach(vote => {
    if (vote === 'upvote') count++;
    else if (vote === 'downvote') count--;
  });
  return count;
};