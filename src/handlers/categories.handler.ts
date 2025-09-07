import { Request, Response } from 'express';
import { db } from '../database';
import { schema } from '../database/schema';
import { eq } from 'drizzle-orm';
import { createCategoryInputSchema, updateCategoryInputSchema, categorySchema } from '../models/QandA.model';
import { ApiResponse, Category } from '../types';

export const createCategory = async (
  req: Request,
  res: Response<ApiResponse<Category>>
) => {
  try {
    const parseResult = createCategoryInputSchema.safeParse(req.body);
    if (!parseResult.success) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        error: parseResult.error.format()
      });
    }

    const { name, slug } = parseResult.data;

    // Check if category already exists
    const existingCategory = await db
      .select()
      .from(schema.qaCategories)
      .where(eq(schema.qaCategories.slug, slug))
      .limit(1);

    if (existingCategory.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Category with this slug already exists'
      });
    }

    const [newCategory] = await db
      .insert(schema.qaCategories)
      .values({
        name,
        slug
      })
      .returning();

    return res.status(201).json({
      success: true,
      message: 'Category created successfully',
      data: newCategory
    });
  } catch (error) {
    console.error('Create category error:', error);
    return res.status(500).json({
      success: false,
      message: 'An error occurred while creating the category'
    });
  }
};

export const getCategories = async (
  req: Request,
  res: Response<ApiResponse<Category[]>>
) => {
  try {
    const categories = await db
      .select()
      .from(schema.qaCategories)
      .orderBy(schema.qaCategories.name);

    return res.status(200).json({
      success: true,
      message: 'Categories retrieved successfully',
      data: categories
    });
  } catch (error) {
    console.error('Get categories error:', error);
    return res.status(500).json({
      success: false,
      message: 'An error occurred while retrieving categories'
    });
  }
};

export const getCategory = async (
  req: Request,
  res: Response<ApiResponse<Category>>
) => {
  try {
    const { id } = req.params;
    
    // Validate UUID using the model schema
    const idValidation = categorySchema.shape.id.safeParse(id);
    if (!idValidation.success) {
      return res.status(400).json({
        success: false,
        message: 'Invalid category ID format'
      });
    }

    const category = await db
      .select()
      .from(schema.qaCategories)
      .where(eq(schema.qaCategories.id, id))
      .limit(1);

    if (category.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Category not found'
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Category retrieved successfully',
      data: category[0]
    });
  } catch (error) {
    console.error('Get category error:', error);
    return res.status(500).json({
      success: false,
      message: 'An error occurred while retrieving the category'
    });
  }
};

export const updateCategory = async (
  req: Request,
  res: Response<ApiResponse<Category>>
) => {
  try {
    const { id } = req.params;
    
    // Validate UUID using the model schema
    const idValidation = categorySchema.shape.id.safeParse(id);
    if (!idValidation.success) {
      return res.status(400).json({
        success: false,
        message: 'Invalid category ID format'
      });
    }
    
    const parseResult = updateCategoryInputSchema.safeParse(req.body);
    
    if (!parseResult.success) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        error: parseResult.error.format()
      });
    }

    const updates = parseResult.data;

    // Check if category exists
    const existingCategory = await db
      .select()
      .from(schema.qaCategories)
      .where(eq(schema.qaCategories.id, id))
      .limit(1);

    if (existingCategory.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Category not found'
      });
    }

    // Check if slug is being updated and if it already exists
    if (updates.slug && updates.slug !== existingCategory[0].slug) {
      const slugExists = await db
        .select()
        .from(schema.qaCategories)
        .where(eq(schema.qaCategories.slug, updates.slug))
        .limit(1);

      if (slugExists.length > 0) {
        return res.status(400).json({
          success: false,
          message: 'Category with this slug already exists'
        });
      }
    }

    const [updatedCategory] = await db
      .update(schema.qaCategories)
      .set(updates)
      .where(eq(schema.qaCategories.id, id))
      .returning();

    return res.status(200).json({
      success: true,
      message: 'Category updated successfully',
      data: updatedCategory
    });
  } catch (error) {
    console.error('Update category error:', error);
    return res.status(500).json({
      success: false,
      message: 'An error occurred while updating the category'
    });
  }
};

export const deleteCategory = async (
  req: Request,
  res: Response<ApiResponse>
) => {
  try {
    const { id } = req.params;
    
    // Validate UUID using the model schema
    const idValidation = categorySchema.shape.id.safeParse(id);
    if (!idValidation.success) {
      return res.status(400).json({
        success: false,
        message: 'Invalid category ID format'
      });
    }

    // Check if category exists
    const existingCategory = await db
      .select()
      .from(schema.qaCategories)
      .where(eq(schema.qaCategories.id, id))
      .limit(1);

    if (existingCategory.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Category not found'
      });
    }

    // Check if category has questions
    const questionsInCategory = await db
      .select()
      .from(schema.questions)
      .where(eq(schema.questions.categoryId, id))
      .limit(1);

    if (questionsInCategory.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete category that has questions'
      });
    }

    await db
      .delete(schema.qaCategories)
      .where(eq(schema.qaCategories.id, id));

    return res.status(200).json({
      success: true,
      message: 'Category deleted successfully'
    });
  } catch (error) {
    console.error('Delete category error:', error);
    return res.status(500).json({
      success: false,
      message: 'An error occurred while deleting the category'
    });
  }
}; 