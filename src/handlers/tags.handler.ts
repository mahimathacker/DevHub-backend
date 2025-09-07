import { Request, Response } from 'express';
import { db } from '../database';
import { schema } from '../database/schema';
import { eq, like, desc, asc, sql, inArray, and } from 'drizzle-orm';
import { ApiResponse } from '../types';
import { generateSlugByTitle } from '../utils/constants';

export const createTag = async (
  req: Request,
  res: Response<ApiResponse<any>>
) => {
  try {
    const { name } = req.body;

    if (!name || typeof name !== 'string' || name.trim().length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Tag name is required'
      });
    }

    const slug = generateSlugByTitle(name.trim());

    // Check if tag already exists
    const existingTag = await db
      .select()
      .from(schema.tags)
      .where(eq(schema.tags.slug, slug))
      .limit(1);

    if (existingTag.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'A tag with this name already exists'
      });
    }

    const [newTag] = await db
      .insert(schema.tags)
      .values({
        name: name.trim(),
        slug,
        usage_count: 0
      })
      .returning();

    return res.status(201).json({
      success: true,
      message: 'Tag created successfully',
      data: newTag
    });
  } catch (error) {
    console.error('Create tag error:', error);
    return res.status(500).json({
      success: false,
      message: 'An error occurred while creating the tag'
    });
  }
};

export const getTags = async (
  req: Request,
  res: Response<ApiResponse<any[]>>
) => {
  try {
    const { search, sort = 'name', order = 'asc', limit = '50' } = req.query;
    
    const pageSize = parseInt(limit as string) || 50;
    
    // Build query based on search and sort
    let tags;
    
    if (search) {
      const searchCondition = sql`(${schema.tags.name} ILIKE ${`%${search}%`} OR ${schema.tags.slug} ILIKE ${`%${search}%`})`;
      
      if (sort === 'usage') {
        tags = order === 'desc' 
          ? await db.select().from(schema.tags).where(searchCondition).orderBy(desc(schema.tags.usage_count)).limit(pageSize)
          : await db.select().from(schema.tags).where(searchCondition).orderBy(asc(schema.tags.usage_count)).limit(pageSize);
      } else if (sort === 'created') {
        tags = order === 'desc' 
          ? await db.select().from(schema.tags).where(searchCondition).orderBy(desc(schema.tags.created_at)).limit(pageSize)
          : await db.select().from(schema.tags).where(searchCondition).orderBy(asc(schema.tags.created_at)).limit(pageSize);
      } else {
        tags = order === 'desc' 
          ? await db.select().from(schema.tags).where(searchCondition).orderBy(desc(schema.tags.name)).limit(pageSize)
          : await db.select().from(schema.tags).where(searchCondition).orderBy(asc(schema.tags.name)).limit(pageSize);
      }
    } else {
      if (sort === 'usage') {
        tags = order === 'desc' 
          ? await db.select().from(schema.tags).orderBy(desc(schema.tags.usage_count)).limit(pageSize)
          : await db.select().from(schema.tags).orderBy(asc(schema.tags.usage_count)).limit(pageSize);
      } else if (sort === 'created') {
        tags = order === 'desc' 
          ? await db.select().from(schema.tags).orderBy(desc(schema.tags.created_at)).limit(pageSize)
          : await db.select().from(schema.tags).orderBy(asc(schema.tags.created_at)).limit(pageSize);
      } else {
        tags = order === 'desc' 
          ? await db.select().from(schema.tags).orderBy(desc(schema.tags.name)).limit(pageSize)
          : await db.select().from(schema.tags).orderBy(asc(schema.tags.name)).limit(pageSize);
      }
    }

    return res.status(200).json({
      success: true,
      message: 'Tags retrieved successfully',
      data: tags
    });
  } catch (error) {
    console.error('Get tags error:', error);
    return res.status(500).json({
      success: false,
      message: 'An error occurred while retrieving tags'
    });
  }
};

export const getTagBySlug = async (
  req: Request<{ slug: string }>,
  res: Response<ApiResponse<any>>
) => {
  try {
    const { slug } = req.params;

    const tag = await db
      .select()
      .from(schema.tags)
      .where(eq(schema.tags.slug, slug))
      .limit(1);

    if (tag.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Tag not found'
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Tag retrieved successfully',
      data: tag[0]
    });
  } catch (error) {
    console.error('Get tag error:', error);
    return res.status(500).json({
      success: false,
      message: 'An error occurred while retrieving the tag'
    });
  }
};

export const updateTag = async (
  req: Request,
  res: Response<ApiResponse<any>>
) => {
  try {
    const { id } = req.params;
    const { name } = req.body;

    if (!name || typeof name !== 'string' || name.trim().length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Tag name is required'
      });
    }

    // Check if tag exists
    const existingTag = await db
      .select()
      .from(schema.tags)
      .where(eq(schema.tags.id, id))
      .limit(1);

    if (existingTag.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Tag not found'
      });
    }

    const slug = generateSlugByTitle(name.trim());

    // Check if new slug already exists (excluding current tag)
    const slugExists = await db
      .select()
      .from(schema.tags)
      .where(sql`${schema.tags.slug} = ${slug} AND ${schema.tags.id} != ${id}`)
      .limit(1);

    if (slugExists.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'A tag with this name already exists'
      });
    }

    const [updatedTag] = await db
      .update(schema.tags)
      .set({
        name: name.trim(),
        slug,
        updated_at: new Date()
      })
      .where(eq(schema.tags.id, id))
      .returning();

    return res.status(200).json({
      success: true,
      message: 'Tag updated successfully',
      data: updatedTag
    });
  } catch (error) {
    console.error('Update tag error:', error);
    return res.status(500).json({
      success: false,
      message: 'An error occurred while updating the tag'
    });
  }
};

export const deleteTag = async (
  req: Request,
  res: Response<ApiResponse>
) => {
  try {
    const { id } = req.params;

    // Check if tag exists
    const tag = await db
      .select()
      .from(schema.tags)
      .where(eq(schema.tags.id, id))
      .limit(1);

    if (tag.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Tag not found'
      });
    }

    // Check if tag is being used
    if (tag[0] && tag[0].usage_count && tag[0].usage_count > 0) {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete tag that is being used by questions'
      });
    }

    await db
      .delete(schema.tags)
      .where(eq(schema.tags.id, id));

    return res.status(200).json({
      success: true,
      message: 'Tag deleted successfully'
    });
  } catch (error) {
    console.error('Delete tag error:', error);
    return res.status(500).json({
      success: false,
      message: 'An error occurred while deleting the tag'
    });
  }
};

// Helper function to create or get existing tags
export const createOrGetTags = async (tagNames: string[]): Promise<string[]> => {
  const tagIds: string[] = [];
  
  for (const tagName of tagNames) {
    // Validate tag name - should not be a UUID
    const trimmedName = tagName.trim();
    
    // Check if it looks like a UUID (basic validation)
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (uuidRegex.test(trimmedName)) {
      console.warn(`Skipping invalid tag name (looks like UUID): ${trimmedName}`);
      continue;
    }
    
    // Check if tag name is too short or too long
    if (trimmedName.length < 2 || trimmedName.length > 50) {
      console.warn(`Skipping invalid tag name (length): ${trimmedName}`);
      continue;
    }
    
    // Check if tag name contains only valid characters
    if (!/^[a-zA-Z0-9\s\-_]+$/.test(trimmedName)) {
      console.warn(`Skipping invalid tag name (invalid characters): ${trimmedName}`);
      continue;
    }
    
    const slug = generateSlugByTitle(trimmedName);
    
    // Try to find existing tag
    let tag = await db
      .select()
      .from(schema.tags)
      .where(eq(schema.tags.slug, slug))
      .limit(1);

    if (tag.length === 0) {
      // Create new tag
      const [newTag] = await db
        .insert(schema.tags)
        .values({
          name: trimmedName,
          slug,
          usage_count: 1
        })
        .returning();
      tagIds.push(newTag.id);
    } else {
      // Update usage count for existing tag
      await db
        .update(schema.tags)
        .set({ 
          usage_count: sql`${schema.tags.usage_count} + 1`,
          updated_at: new Date()
        })
        .where(eq(schema.tags.id, tag[0].id));
      tagIds.push(tag[0].id);
    }
  }
  
  return tagIds;
};

// Helper function to remove tags from question
export const removeTagsFromQuestion = async (questionId: string, tagIds: string[]): Promise<void> => {
  // Delete question-tag relationships
  await db
    .delete(schema.questionTags)
    .where(and(
      eq(schema.questionTags.question_id, questionId),
      inArray(schema.questionTags.tag_id, tagIds)
    ));

  // Decrease usage count for removed tags
  for (const tagId of tagIds) {
    await db
      .update(schema.tags)
      .set({ 
        usage_count: sql`GREATEST(${schema.tags.usage_count} - 1, 0)`,
        updated_at: new Date()
      })
      .where(eq(schema.tags.id, tagId));
  }
};

// Get popular tags (most used)
export const getPopularTags = async (
  req: Request,
  res: Response<ApiResponse<any[]>>
) => {
  try {
    const { limit = '10' } = req.query;
    const pageSize = parseInt(limit as string) || 10;

    const tags = await db
      .select()
      .from(schema.tags)
      .orderBy(desc(schema.tags.usage_count))
      .limit(pageSize);

    return res.status(200).json({
      success: true,
      message: 'Popular tags retrieved successfully',
      data: tags
    });
  } catch (error) {
    console.error('Get popular tags error:', error);
    return res.status(500).json({
      success: false,
      message: 'An error occurred while retrieving popular tags'
    });
  }
};

// Get questions by tag
export const getQuestionsByTag = async (
  req: Request<{ slug: string }>,
  res: Response<ApiResponse<any[]>>
) => {
  try {
    const { slug } = req.params;
    const { page = '1', limit = '10' } = req.query;
    
    const pageNumber = parseInt(page as string) || 1;
    const pageSize = parseInt(limit as string) || 10;
    const offset = (pageNumber - 1) * pageSize;

    // First check if tag exists
    const tag = await db
      .select()
      .from(schema.tags)
      .where(eq(schema.tags.slug, slug))
      .limit(1);

    if (tag.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Tag not found'
      });
    }

    // Get questions with this tag
    const questions = await db
      .select({
        id: schema.questions.id,
        title: schema.questions.title,
        slug: schema.questions.slug,
        description: schema.questions.description,
        user_id: schema.questions.user_id,
        categoryId: schema.questions.categoryId,
        status: schema.questions.status,
        viewCount: schema.questions.viewCount,
        votes: schema.questions.votes,
        createdAt: schema.questions.createdAt,
        updatedAt: schema.questions.updatedAt
      })
      .from(schema.questions)
      .innerJoin(schema.questionTags, eq(schema.questions.id, schema.questionTags.question_id))
      .innerJoin(schema.tags, eq(schema.questionTags.tag_id, schema.tags.id))
      .where(eq(schema.tags.slug, slug))
      .orderBy(desc(schema.questions.createdAt))
      .limit(pageSize)
      .offset(offset);

    // Get total count
    const [{ count }] = await db
      .select({ count: sql<number>`count(*)` })
      .from(schema.questions)
      .innerJoin(schema.questionTags, eq(schema.questions.id, schema.questionTags.question_id))
      .innerJoin(schema.tags, eq(schema.questionTags.tag_id, schema.tags.id))
      .where(eq(schema.tags.slug, slug));

    return res.status(200).json({
      success: true,
      message: `Questions with tag '${tag[0].name}' retrieved successfully`,
      data: questions,
      pagination: {
        total: count,
        page: pageNumber,
        limit: pageSize,
        pages: Math.ceil(count / pageSize)
      }
    });
  } catch (error) {
    console.error('Get questions by tag error:', error);
    return res.status(500).json({
      success: false,
      message: 'An error occurred while retrieving questions by tag'
    });
  }
};

// Get tag statistics
export const getTagStats = async (
  req: Request,
  res: Response<ApiResponse<any>>
) => {
  try {
    const [{ totalTags }] = await db
      .select({ totalTags: sql<number>`count(*)` })
      .from(schema.tags);

    const [{ totalUsage }] = await db
      .select({ totalUsage: sql<number>`COALESCE(SUM(usage_count), 0)` })
      .from(schema.tags);

    const [{ mostUsedTag }] = await db
      .select({ 
        mostUsedTag: sql<string>`name` 
      })
      .from(schema.tags)
      .orderBy(desc(schema.tags.usage_count))
      .limit(1);

    // Get count of invalid tags (UUIDs as names)
    const [{ invalidTagsCount }] = await db
      .select({ 
        invalidTagsCount: sql<number>`count(*)` 
      })
      .from(schema.tags)
      .where(sql`name ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'`);

    return res.status(200).json({
      success: true,
      message: 'Tag statistics retrieved successfully',
      data: {
        totalTags,
        totalUsage,
        mostUsedTag: mostUsedTag || 'None',
        invalidTagsCount
      }
    });
  } catch (error) {
    console.error('Get tag stats error:', error);
    return res.status(500).json({
      success: false,
      message: 'An error occurred while retrieving tag statistics'
    });
  }
};

// Clean up invalid tags (UUIDs as names)
export const cleanupInvalidTags = async (
  req: Request,
  res: Response<ApiResponse<any>>
) => {
  try {
    // Find all tags with UUID names
    const invalidTags = await db
      .select()
      .from(schema.tags)
      .where(sql`name ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'`);

    if (invalidTags.length === 0) {
      return res.status(200).json({
        success: true,
        message: 'No invalid tags found',
        data: { cleanedCount: 0 }
      });
    }

    // Delete invalid tags and their relationships
    for (const tag of invalidTags) {
      // Delete question-tag relationships first
      await db
        .delete(schema.questionTags)
        .where(eq(schema.questionTags.tag_id, tag.id));
      
      // Delete the tag
      await db
        .delete(schema.tags)
        .where(eq(schema.tags.id, tag.id));
    }

    return res.status(200).json({
      success: true,
      message: `Cleaned up ${invalidTags.length} invalid tags`,
      data: { 
        cleanedCount: invalidTags.length,
        deletedTags: invalidTags.map(t => ({ id: t.id, name: t.name }))
      }
    });
  } catch (error) {
    console.error('Cleanup invalid tags error:', error);
    return res.status(500).json({
      success: false,
      message: 'An error occurred while cleaning up invalid tags'
    });
  }
}; 