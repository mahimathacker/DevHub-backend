import { Request, Response } from 'express';
import { db } from '../database';
import { schema } from '../database/schema';
import { eq, and, desc, asc, sql } from 'drizzle-orm';
import { createAnswerInputSchema, updateAnswerInputSchema, answerSchema } from '../models/QandA.model';
import { ApiResponse, Answer } from '../types';
import { uploadToS3Stream, uploadMultipleImagesToS3 } from './upload-image.handler';
import { users } from '../database/migrations/001-create-hackathons-blockchain-table';

export const createAnswer = async (
  req: Request,
  res: Response<ApiResponse<Answer>>
) => {
  try {
    const parseResult = createAnswerInputSchema.safeParse(req.body);
    if (!parseResult.success) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        error: parseResult.error.format()
      });
    }

    const { description, question_id } = parseResult.data;
    const user_id = req.user?.id;

    if (!user_id) {
      return res.status(401).json({
        success: false,
        message: 'Unauthorized'
      });
    }

    // Check if the question exists
    const existingQuestion = await db
      .select()
      .from(schema.questions)
      .where(eq(schema.questions.id, question_id))
      .limit(1);

    if (existingQuestion.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Question not found'
      });
    }

    // Handle image uploads
    let imageUrls: string[] = [];
    if (req.files && Array.isArray(req.files) && req.files.length > 0) {
      try {
        imageUrls = await uploadMultipleImagesToS3(req.files, user_id, 'answers');
      } catch (uploadError) {
        console.error('Error uploading images:', uploadError);
        return res.status(500).json({
          success: false,
          message: 'Error uploading images'
        });
      }
    }

    const [newAnswer] = await db
      .insert(schema.answers)
      .values({
        description,
        images: imageUrls as any,
        question_id,
        user_id,
        votes: {} as any,
        isBest: false,
        viewCount: 0
      })
      .returning();

    return res.status(201).json({
      success: true,
      message: 'Answer created successfully',
      data: newAnswer as Answer
    });
  } catch (error) {
    console.error('Create answer error:', error);
    return res.status(500).json({
      success: false,
      message: 'An error occurred while creating the answer'
    });
  }
};

export const getAnswerById = async (
  req: Request<{ id: string }>,
  res: Response<ApiResponse<Answer>>
) => {
  try {
    const { id } = req.params;
    
    // Validate UUID using the model schema
    const idValidation = answerSchema.shape.id.safeParse(id);
    if (!idValidation.success) {
      return res.status(400).json({
        success: false,
        message: 'Invalid answer ID format'
      });
    }

    const answer = await db
      .select({
        id: schema.answers.id,
        description: schema.answers.description,
        images: schema.answers.images,
        question_id: schema.answers.question_id,
        user_id: schema.answers.user_id,
        createdAt: schema.answers.createdAt,
        updatedAt: schema.answers.updatedAt,
        votes: schema.answers.votes,
        isBest: schema.answers.isBest,
        viewCount: schema.answers.viewCount,
        // User data
        user_name: sql`(${users.raw_user_meta_data} ->> 'name')`.as('user_name'),
        username: sql`(${users.raw_user_meta_data} ->> 'username')`.as('username'),
        user_avatar: sql`(${users.raw_user_meta_data} ->> 'avatar_url')`.as('user_avatar'),
        user_email: users.email
      })
      .from(schema.answers)
      .leftJoin(users, eq(sql`${schema.answers.user_id}::uuid`, users.id))
      .where(eq(schema.answers.id, id))
      .limit(1);

    if (answer.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Answer not found'
      });
    }

    // Calculate vote count and format user data
    const voteCount = calculateVoteTotal(answer[0].votes as Record<string, 'upvote' | 'downvote'> || {});
    const { user_name, username, user_avatar, user_email, ...answerData } = answer[0];
    const answerWithVoteCount = { 
      ...answerData, 
      voteCount,
      user: {
        id: answer[0].user_id,
        name: user_name,
        username: username,
        avatar_url: user_avatar,
        email: user_email
      }
    } as Answer & { 
      voteCount: number;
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
      message: 'Answer retrieved successfully',
      data: answerWithVoteCount
    });
  } catch (error) {
    console.error('Get answer error:', error);
    return res.status(500).json({
      success: false,
      message: 'An error occurred while retrieving the answer'
    });
  }
};

export const getAnswers = async (
  req: Request<{}, {}, {}, { question_id?: string, user_id?: string, sort?: string, page?: string, limit?: string }>,
  res: Response<ApiResponse<Answer[]>>
) => {
  try {
    const { 
      question_id, 
      user_id,
      sort = 'latest', 
      page = '1', 
      limit = '10' 
    } = req.query;
    
    // Parse pagination parameters
    const pageNumber = parseInt(page) || 1;
    const pageSize = parseInt(limit) || 10;
    const offset = (pageNumber - 1) * pageSize;
    
    // Build query conditions
    const conditions = [];
    
    if (question_id) {
      conditions.push(eq(schema.answers.question_id, question_id));
    }
    
    if (user_id) {
      conditions.push(eq(schema.answers.user_id, user_id));
    }

    // Build the query with user data
    let baseQuery = db
      .select({
        id: schema.answers.id,
        description: schema.answers.description,
        images: schema.answers.images,
        question_id: schema.answers.question_id,
        user_id: schema.answers.user_id,
        createdAt: schema.answers.createdAt,
        updatedAt: schema.answers.updatedAt,
        votes: schema.answers.votes,
        isBest: schema.answers.isBest,
        viewCount: schema.answers.viewCount,
        // User data
        user_name: sql`(${users.raw_user_meta_data} ->> 'name')`.as('user_name'),
        username: sql`(${users.raw_user_meta_data} ->> 'username')`.as('username'),
        user_avatar: sql`(${users.raw_user_meta_data} ->> 'avatar_url')`.as('user_avatar'),
        user_email: users.email
      })
      .from(schema.answers)
      .leftJoin(users, eq(sql`${schema.answers.user_id}::uuid`, users.id))
      .where(conditions.length > 0 ? and(...conditions) : undefined);

    // Apply sorting
    let query;
    switch (sort) {
      case 'oldest':
        query = baseQuery.orderBy(asc(schema.answers.createdAt));
        break;
      case 'highest_votes':
        // Note: This is a simplification - sorting by JSONB vote count is more complex
        query = baseQuery.orderBy(desc(schema.answers.votes));
        break;
      case 'best_first':
        // Sort by is_best first (true values first), then by votes
        query = baseQuery.orderBy(desc(schema.answers.isBest), desc(schema.answers.votes));
        break;
      case 'latest':
      default:
        query = baseQuery.orderBy(desc(schema.answers.createdAt));
        break;
    }

    // Get total count for pagination
    const countQuery = db
      .select({ count: sql<number>`count(*)` })
      .from(schema.answers)
      .where(conditions.length > 0 ? and(...conditions) : undefined);
    
    const [{ count }] = await countQuery;

    // Apply pagination
    const answers = await query.limit(pageSize).offset(offset);

    // Calculate vote count for each answer and format user data
    const answersWithVoteCounts = answers.map((answer: any) => {
      const voteCount = calculateVoteTotal(answer.votes as Record<string, 'upvote' | 'downvote'> || {});
      const { user_name, username, user_avatar, user_email, ...answerData } = answer;
      return { 
        ...answerData, 
        voteCount,
        user: {
          id: answer.user_id,
          name: user_name,
          username: username,
          avatar_url: user_avatar,
          email: user_email
        }
      } as Answer & { 
        voteCount: number;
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
      message: 'Answers retrieved successfully',
      data: answersWithVoteCounts,
      pagination: {
        total: count,
        page: pageNumber,
        limit: pageSize,
        pages: Math.ceil(count / pageSize)
      }
    });
  } catch (error) {
    console.error('Get answers error:', error);
    return res.status(500).json({
      success: false,
      message: 'An error occurred while retrieving answers'
    });
  }
};

export const updateAnswer = async (
  req: Request,
  res: Response<ApiResponse<Answer>>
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

    const parseResult = updateAnswerInputSchema.safeParse(req.body);
    if (!parseResult.success) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        error: parseResult.error.format()
      });
    }

    const updates = parseResult.data;

    // Check if answer exists and user owns it
    const existingAnswer = await db
      .select()
      .from(schema.answers)
      .where(and(
        eq(schema.answers.id, id),
        eq(schema.answers.user_id, user_id)
      ))
      .limit(1);

    if (existingAnswer.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Answer not found or you are not authorized to update it'
      });
    }

    // Handle image uploads
    let imageUrls = existingAnswer[0].images as string[] || [];
    if (req.files && Array.isArray(req.files) && req.files.length > 0) {
      try {
        const newImageUrls = await uploadMultipleImagesToS3(req.files, user_id, 'answers');
        imageUrls = [...imageUrls, ...newImageUrls];
      } catch (uploadError) {
        console.error('Error uploading images:', uploadError);
        return res.status(500).json({
          success: false,
          message: 'Error uploading images'
        });
      }
    }

    const updateData = {
      ...updates,
      images: imageUrls as any
    };

    const [updatedAnswer] = await db
      .update(schema.answers)
      .set(updateData)
      .where(eq(schema.answers.id, id))
      .returning();

    return res.status(200).json({
      success: true,
      message: 'Answer updated successfully',
      data: updatedAnswer as Answer
    });
  } catch (error) {
    console.error('Update answer error:', error);
    return res.status(500).json({
      success: false,
      message: 'An error occurred while updating the answer'
    });
  }
};

export const deleteAnswer = async (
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

    // Check if answer exists and user owns it
    const answer = await db
      .select()
      .from(schema.answers)
      .where(and(
        eq(schema.answers.id, id),
        eq(schema.answers.user_id, user_id)
      ))
      .limit(1);

    if (answer.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Answer not found or you are not authorized to delete it'
      });
    }

    await db
      .delete(schema.answers)
      .where(eq(schema.answers.id, id));

    return res.status(200).json({
      success: true,
      message: 'Answer deleted successfully'
    });
  } catch (error) {
    console.error('Delete answer error:', error);
    return res.status(500).json({
      success: false,
      message: 'An error occurred while deleting the answer'
    });
  }
};

export const voteAnswer = async (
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

    // Get current answer
    const answer = await db
      .select()
      .from(schema.answers)
      .where(eq(schema.answers.id, id))
      .limit(1);

    if (answer.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Answer not found'
      });
    }

    // Handle vote logic
    const currentVotes = answer[0].votes as Record<string, 'upvote' | 'downvote'> || {};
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
      .update(schema.answers)
      .set({ votes: currentVotes as any })
      .where(eq(schema.answers.id, id));

    // Calculate vote count
    const voteCount = calculateVoteTotal(currentVotes);

    return res.status(200).json({
      success: true,
      message: `Answer ${vote === 'up' ? 'upvoted' : 'downvoted'} successfully`,
      data: {
        voteCount
      }
    });
  } catch (error) {
    console.error('Vote answer error:', error);
    return res.status(500).json({
      success: false,
      message: 'An error occurred while voting on the answer'
    });
  }
};

export const acceptAnswer = async (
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

    // Get the answer and its question
    const answer = await db
      .select()
      .from(schema.answers)
      .where(eq(schema.answers.id, id))
      .limit(1);

    if (answer.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Answer not found'
      });
    }

    // Check if user owns the question
    const question = await db
      .select()
      .from(schema.questions)
      .where(and(
        eq(schema.questions.id, answer[0].question_id!),
        eq(schema.questions.user_id, user_id)
      ))
      .limit(1);

    if (question.length === 0) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to accept this answer'
      });
    }

    // Update the answer to mark it as best
    await db
      .update(schema.answers)
      .set({ isBest: true })
      .where(eq(schema.answers.id, id));

    return res.status(200).json({
      success: true,
      message: 'Answer accepted successfully'
    });
  } catch (error) {
    console.error('Accept answer error:', error);
    return res.status(500).json({
      success: false,
      message: 'An error occurred while accepting the answer'
    });
  }
};

export const getAnswersByQuestionId = async (
  req: Request<{ id: string }, {}, {}, { sort?: string, page?: string, limit?: string }>,
  res: Response<ApiResponse<Answer[]>>
) => {
  try {
    const { id } = req.params; 
    const { 
      sort = 'latest', 
      page = '1', 
      limit = '10' 
    } = req.query;
    
    // Parse pagination parameters
    const pageNumber = parseInt(page) || 1;
    const pageSize = parseInt(limit) || 10;
    const offset = (pageNumber - 1) * pageSize;
    
    // Build the query with user data
    let baseQuery = db
      .select({
        id: schema.answers.id,
        description: schema.answers.description,
        images: schema.answers.images,
        question_id: schema.answers.question_id,
        user_id: schema.answers.user_id,
        createdAt: schema.answers.createdAt,
        updatedAt: schema.answers.updatedAt,
        votes: schema.answers.votes,
        isBest: schema.answers.isBest,
        viewCount: schema.answers.viewCount,
        // User data
        user_name: sql`(${users.raw_user_meta_data} ->> 'name')`.as('user_name'),
        username: sql`(${users.raw_user_meta_data} ->> 'username')`.as('username'),
        user_avatar: sql`(${users.raw_user_meta_data} ->> 'avatar_url')`.as('user_avatar'),
        user_email: users.email
      })
      .from(schema.answers)
      .leftJoin(users, eq(sql`${schema.answers.user_id}::uuid`, users.id))
      .where(eq(schema.answers.question_id, id));

    // Apply sorting
    let query;
    switch (sort) {
      case 'oldest':
        query = baseQuery.orderBy(asc(schema.answers.createdAt));
        break;
      case 'highest_votes':
        // Note: This is a simplification - sorting by JSONB vote count is more complex
        query = baseQuery.orderBy(desc(schema.answers.votes));
        break;
      case 'best_first':
        // Sort by is_best first (true values first), then by votes
        query = baseQuery.orderBy(desc(schema.answers.isBest), desc(schema.answers.votes));
        break;
      case 'latest':
      default:
        query = baseQuery.orderBy(desc(schema.answers.createdAt));
        break;
    }

    // Get total count for pagination
    const countQuery = db
      .select({ count: sql<number>`count(*)` })
      .from(schema.answers)
      .where(eq(schema.answers.question_id, id));
    
    const [{ count }] = await countQuery;

    // Apply pagination
    const answers = await query.limit(pageSize).offset(offset);

    // Calculate vote count for each answer and format user data
    const answersWithVoteCounts = answers.map((answer: any) => {
      const voteCount = calculateVoteTotal(answer.votes as Record<string, 'upvote' | 'downvote'> || {});
      const { user_name, username, user_avatar, user_email, ...answerData } = answer;
      return { 
        ...answerData, 
        voteCount,
        user: {
          id: answer.user_id,
          name: user_name,
          username: username,
          avatar_url: user_avatar,
          email: user_email
        }
      } as Answer & { 
        voteCount: number;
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
      message: 'Answers retrieved successfully',
      data: answersWithVoteCounts,
      pagination: {
        total: count,
        page: pageNumber,
        limit: pageSize,
        pages: Math.ceil(count / pageSize)
      }
    });
  } catch (error) {
    console.error('Get answers error:', error);
    return res.status(500).json({
      success: false,
      message: 'An error occurred while retrieving answers'
    });
  }
};

export const getUserAnswerVote = async (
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

    // Get the answer with votes
    const answer = await db
      .select()
      .from(schema.answers)
      .where(eq(schema.answers.id, id))
      .limit(1);

    if (answer.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Answer not found'
      });
    }

    // Initialize votes object if it doesn't exist
    const votes = answer[0].votes as Record<string, 'upvote' | 'downvote'> || {};
    
    // Check if user has voted
    const userVote = votes[user_id];
    const hasVoted = !!userVote;
    
    // Calculate total vote count
    const voteCount = calculateVoteTotal(votes);

    return res.status(200).json({
      success: true,
      message: hasVoted ? `User has already voted on this answer` : 'User has not voted on this answer',
      data: {
        hasVoted,
        voteType: userVote,
        voteCount
      }
    });
  } catch (error) {
    console.error('Get user answer vote error:', error);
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

