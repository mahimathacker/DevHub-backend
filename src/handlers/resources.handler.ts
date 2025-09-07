import { Request, Response } from "express";
import { db } from "../database";
import { schema } from "../database/schema";
import { sql, desc, asc, eq } from "drizzle-orm";
import { ApiResponse, PaginatedApiResponse, resourceSchema } from "../models/resorces.model";

export async function getResources(
    req: Request,
    res: Response<PaginatedApiResponse>
) {
    try {
        const limit = Math.max(Number(req.query.limit) || 10, 1)
        const cursor = req.query.cursor ? Number(req.query.cursor) : null;
        const { keyword, category, language, difficulty_level, price_type, resource_type, sortby } = req.query;

        const conditions = [];

        if (cursor) {
            conditions.push(sql`${schema.resources.id} < ${cursor}`)
        }
        if (keyword) {
            conditions.push(sql`(
                ${schema.resources.title} ILIKE ${'%' + keyword + '%'} OR
                ${schema.resources.description} ILIKE ${'%' + keyword + '%'} OR
                ${schema.resources.platform} ILIKE ${'%' + keyword + '%'} OR
                ${schema.resources.content_by} ILIKE ${'%' + keyword + '%'} OR
                ${schema.resources.additional_info} ILIKE ${'%' + keyword + '%'}
            )`)
        }

        if (category) {
            let categoriesArray: number[] = [];
            if (typeof category == 'string') {
                categoriesArray = category.split(',').map(Number);
            } else if (Array.isArray(category)) {
                categoriesArray.map(Number);
            }

            if (categoriesArray.length > 0) {
                conditions.push(sql`(${schema.resources.category_id} IN (${sql.join(categoriesArray, sql`, `)}))`);
            }
        }

        if (language) {
            let languagesArray: number[] = [];
            if (typeof language == 'string') {
                languagesArray = language.split(',').map(Number);
            } else if (Array.isArray(language)) {
                languagesArray.map(Number);
            }

            if (languagesArray.length > 0) {
                conditions.push(sql`(${schema.resources.language_id} IN (${sql.join(languagesArray, sql`,`)}))`);
            }
        }

        if (difficulty_level) {
            let difficultylevelArray: number[] = [];
            if (typeof difficulty_level == 'string') {
                difficultylevelArray = difficulty_level.split(',').map(Number);
            } else if (Array.isArray(difficulty_level)) {
                difficultylevelArray.map(Number);
            }
            if (difficultylevelArray.length > 0) {
                conditions.push(sql`(${schema.resources.difficulty_level_id} IN (${sql.join(difficultylevelArray, sql`,`)}))`)
            }
        }

        if (price_type) {
            let priceAAray: number[] = [];
            if (typeof price_type == 'string') {
                priceAAray = price_type.split(',').map(Number);
            } else if (Array.isArray(price_type)) {
                priceAAray.map(Number);
            }
            if (priceAAray.length > 0) {
                conditions.push(sql`(${schema.resources.price_id} IN (${sql.join(priceAAray, sql`, `)}))`)
            }
        }

        if (resource_type) {
            let typeArray: number[] = [];
            if (typeof resource_type == 'string') {
                typeArray = resource_type.split(',').map(Number);
            } else if (Array.isArray(resource_type)) {
                typeArray.map(Number);
            }
            if (typeArray.length > 0) {
                conditions.push(sql`(${schema.resources.type_id} IN (${sql.join(typeArray, sql`, `)}))`)
            }
        }
        const query = db.select().from(schema.resources);

        if (conditions.length > 0) {
            query.where(sql.join(conditions, sql` AND `));
        }
        switch (sortby) {
            case 'newest':
                query.orderBy(desc(schema.resources.created_at));
                break;
            case 'oldest':
                query.orderBy(asc(schema.resources.created_at));
                break;
            default:
                query.orderBy(desc(schema.resources.id));
                break;
        }
        const resources = await query.limit(limit + 1);
        const hasMore = resources.length > limit;
        const limitedResources = hasMore ? resources.slice(0, limit) : resources;
        const validatedResources = limitedResources.map(resource =>
            resourceSchema.parse({
                ...resource,
                tags: resource.tags || [],
                created_at: resource.created_at,
                updated_at: resource.updated_at
            })
        );
        const nextCursor = hasMore ? limitedResources[limitedResources.length - 1].id.toString() : null;
        return res.status(200).json({
            data: validatedResources,
            limit,
            hasMore,
            nextCursor,
        });



    } catch (error) {
        console.error(error);
        return res.status(500).json({
            error: "Internal Server Error",
            message: error instanceof Error ? error.message : "Unknown error occurred"
        });
    }
}

export async function getLatestResources(req: Request, res: Response<ApiResponse>) {
    try {
        const { keyword } = req.query;
        const query = db.select().from(schema.resources);

        if (keyword) {
            query.where(sql`(
                ${schema.resources.title} ILIKE ${'%' + keyword + '%'} OR
                ${schema.resources.description} ILIKE ${'%' + keyword + '%'} OR
                ${schema.resources.platform} ILIKE ${'%' + keyword + '%'} OR
                ${schema.resources.content_by} ILIKE ${'%' + keyword + '%'} OR
                ${schema.resources.additional_info} ILIKE ${'%' + keyword + '%'})`
            );
        }

        const resources = await query.orderBy(desc(schema.resources.created_at)).limit(10);

        const validatedResources = resources.map(resource =>
            resourceSchema.parse({
                ...resource,
                tags: resource.tags || [],
                created_at: resource.created_at,
                updated_at: resource.updated_at
            })
        );

        return res.status(200).json({ data: validatedResources });
    } catch (error) {
        console.error(error);
        return res.status(500).json({
            error: "Internal Server Error",
            message: error instanceof Error ? error.message : "Unknown error occurred"
        });
    }
}
export async function getResourceById(req: Request<{ id: string }>, res: Response<ApiResponse>) {
    try {
        const id = Number(req.params.id);

        if (isNaN(id)) {
            return res.status(400).json({
                error: "Bad Request",
                message: "Invalid ID format"
            });
        }

        const resource = await db
            .select()
            .from(schema.resources)
            .where(eq(schema.resources.id, id))
            .limit(1);

        if (!resource.length) {
            return res.status(404).json({
                error: "Not Found",
                message: "Resource not found"
            });
        }

        const validatedResource = resourceSchema.parse({
            ...resource[0],
            id: Number(resource[0].id),
            tags: resource[0].tags || [],
            created_at: resource[0].created_at,
            updated_at: resource[0].updated_at
        });

        return res.status(200).json({ data: [validatedResource] });
    } catch (error) {
        console.error(error);
        return res.status(500).json({
            error: "Internal Server Error",
            message: error instanceof Error ? error.message : "Unknown error occurred"
        });
    }
}

export async function getAllResourcesForSitemap(req: Request, res: Response) {
    try {
        const resources = await db.select({
            id: schema.resources.id,
            title: schema.resources.title,
            platform: schema.resources.platform,
            created_at: schema.resources.created_at,
            updated_at: schema.resources.updated_at
        })
            .from(schema.resources)
            .orderBy(desc(schema.resources.updated_at));

        return res.status(200).json({ data: resources });
    } catch (error) {
        console.error(error);
        return res.status(500).json({
            error: "Internal Server Error",
            message: error instanceof Error ? error.message : "Unknown error occurred"
        });
    }
}



