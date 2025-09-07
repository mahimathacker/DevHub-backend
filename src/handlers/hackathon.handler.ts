import { Request, Response } from "express";
import { db } from "../database";
import { hackathonSchema, type Hackathon, type PaginatedApiResponse, type ApiResponse } from "../models/hackathon.model";
import { desc, eq, asc } from "drizzle-orm";
import { schema } from "../database/schema";
import { sql } from "drizzle-orm";
import { z } from "zod";

type SortOption = 'newest' | 'oldest' | 'prize_high' | 'prize_low' | 'start_date' | 'end_date';

// Add this function to update status based on dates
async function updateHackathonStatuses() {
    const currentDate = new Date();

    try {
        // Update past hackathons (end_date/extended_date < current date)
        await db.update(schema.hackathonBlockchain)
            .set({ status_id: 2 }) // 2 for 'past'
            .where(sql`
                COALESCE(${schema.hackathonBlockchain.extended_date}, ${schema.hackathonBlockchain.end_date}) < ${currentDate.toISOString()}::timestamptz
            `);

        // Update ongoing/active hackathons
        await db.update(schema.hackathonBlockchain)
            .set({ status_id: 1 }) // 1 for 'ongoing'
            .where(sql`
                ${schema.hackathonBlockchain.start_date} <= ${currentDate.toISOString()}::timestamptz AND 
                COALESCE(${schema.hackathonBlockchain.extended_date}, ${schema.hackathonBlockchain.end_date}) >= ${currentDate.toISOString()}::timestamptz
            `);

        // Update upcoming hackathons
        await db.update(schema.hackathonBlockchain)
            .set({ status_id: 3 }) // 3 for 'upcoming'
            .where(sql`${schema.hackathonBlockchain.start_date} > ${currentDate.toISOString()}::timestamptz`);

    } catch (error) {
        console.error('Error updating hackathon statuses:', error);
    }
}

export async function getAllHackathons(
    req: Request,
    res: Response<PaginatedApiResponse>
) {
    try {
        // Log database schema information
        console.log("Database schema check:", {
            tableName: 'hackathon_blockchain',
            columns: Object.keys(schema.hackathonBlockchain),
            requiredFields: ['hackathon_url', 'title', 'location', 'submission_periods']
        });

        // Update statuses before fetching
        await updateHackathonStatuses();

        const limit = Math.max(Number(req.query.limit) || 10, 1);
        const cursor = req.query.cursor ? Number(req.query.cursor) : null;
        // Extract search parameters from query
        const { category, location, status, price, date, keyword, sortby } = req.query;

        console.log("Query params:", { ...req.query });

        // Build dynamic query conditions
        const conditions = [];

        if (cursor) {
            conditions.push(sql`${schema.hackathonBlockchain.id} < ${cursor}`);
        }

        // Date filtering
        const { startDate, endDate } = req.query;

        if (startDate || endDate || date) {
            if (date === 'custom' || startDate || endDate) {
                if (startDate && endDate) {
                    conditions.push(sql`
                        (
                            DATE(${schema.hackathonBlockchain.start_date}) >= DATE(${startDate}::timestamptz) AND 
                            DATE(${schema.hackathonBlockchain.start_date}) <= DATE(${endDate}::timestamptz) AND
                            DATE(COALESCE(${schema.hackathonBlockchain.extended_date}, ${schema.hackathonBlockchain.end_date})) <= DATE(${endDate}::timestamptz)
                        )
                    `);
                } else if (startDate) {
                    conditions.push(sql`
                        (
                            DATE(${schema.hackathonBlockchain.start_date}) = DATE(${startDate}::timestamptz) OR
                            (
                                ${schema.hackathonBlockchain.start_date} <= ${startDate}::timestamptz AND 
                                COALESCE(${schema.hackathonBlockchain.extended_date}, ${schema.hackathonBlockchain.end_date}) >= ${startDate}::timestamptz
                            )
                        )
                    `);
                } else if (endDate) {
                    conditions.push(sql`
                        DATE(COALESCE(${schema.hackathonBlockchain.extended_date}, ${schema.hackathonBlockchain.end_date})) = DATE(${endDate}::timestamptz)
                    `);
                }
            } else if (date) {
                const now = new Date();
                const startOfDay = new Date(now.setHours(0, 0, 0, 0));
                const endOfDay = new Date(now.setHours(23, 59, 59, 999));
                const startOfWeek = new Date(now);
                startOfWeek.setDate(now.getDate() - now.getDay());
                const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
                const startOfNextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1);
                const endOfNextMonth = new Date(now.getFullYear(), now.getMonth() + 2, 0);

                switch (date) {
                    case 'today':
                        conditions.push(sql`
                            (${schema.hackathonBlockchain.start_date} <= ${endOfDay.toISOString()}::timestamptz AND
                            COALESCE(${schema.hackathonBlockchain.extended_date}, ${schema.hackathonBlockchain.end_date}) >= ${startOfDay.toISOString()}::timestamptz)
                        `);
                        break;
                    case 'this-week':
                        conditions.push(sql`
                            (${schema.hackathonBlockchain.start_date} <= ${new Date(startOfWeek.getTime() + 7 * 24 * 60 * 60 * 1000).toISOString()}::timestamptz AND
                            COALESCE(${schema.hackathonBlockchain.extended_date}, ${schema.hackathonBlockchain.end_date}) >= ${startOfWeek.toISOString()}::timestamptz)
                        `);
                        break;
                    case 'this-month':
                        conditions.push(sql`
                            (${schema.hackathonBlockchain.start_date} <= ${startOfNextMonth.toISOString()}::timestamptz AND
                            COALESCE(${schema.hackathonBlockchain.extended_date}, ${schema.hackathonBlockchain.end_date}) >= ${startOfMonth.toISOString()}::timestamptz)
                        `);
                        break;
                    case 'next-month':
                        conditions.push(sql`
                            (${schema.hackathonBlockchain.start_date} <= ${endOfNextMonth.toISOString()}::timestamptz AND
                            COALESCE(${schema.hackathonBlockchain.extended_date}, ${schema.hackathonBlockchain.end_date}) >= ${startOfNextMonth.toISOString()}::timestamptz)
                        `);
                        break;
                }
            }
        }

        // Keyword search (improved)
        if (keyword) {
            conditions.push(sql`(
                ${schema.hackathonBlockchain.title} ILIKE ${'%' + keyword + '%'} OR
                ${schema.hackathonBlockchain.description} ILIKE ${'%' + keyword + '%'} OR
                ${schema.hackathonBlockchain.organizer_name} ILIKE ${'%' + keyword + '%'} OR
                ${schema.hackathonBlockchain.hackathon_url} ILIKE ${'%' + keyword + '%'}
            )`);
        }

        // Category filter
        if (category) {
            let categoriesArray: number[] = [];

            // Check if category is a string and split it, else assume it's already an array
            if (typeof category === 'string') {
                categoriesArray = category.split(',').map(Number);  // Convert to array of numbers
            } else if (Array.isArray(category)) {
                categoriesArray = category.map(Number);  // In case it's already an array
            }

            if (categoriesArray.length > 0) {
                conditions.push(sql`${schema.hackathonBlockchain.category_id} IN (${sql.join(categoriesArray, sql`, `)})`);
            }
        }

        // Location filter (handle multiple locations)
        if (location) {
            let locationsArray: number[] = [];

            if (typeof location === 'string') {
                locationsArray = location.split(',').map(Number);
            } else if (Array.isArray(location)) {
                locationsArray = location.map(Number);
            }

            if (locationsArray.length > 0) {
                // Get the base city names for the selected location IDs
                const selectedLocations = await db
                    .select({
                        name: schema.hackathonBlockchain.location
                    })
                    .from(schema.hackathonBlockchain)
                    .where(sql`${schema.hackathonBlockchain.location_id} IN (${sql.join(locationsArray, sql`, `)})`);

                // Extract base city names
                const baseCityNames = selectedLocations.map(loc =>
                    loc.name.split(',')[0].trim().toLowerCase()
                );

                if (baseCityNames.length > 0) {
                    // Find all hackathons where location starts with any of these city names
                    conditions.push(sql`
                        LOWER(SPLIT_PART(${schema.hackathonBlockchain.location}, ',', 1)) IN (${sql.join(
                        baseCityNames.map(city => sql`${city}`),
                        sql`, `
                    )
                        })
                    `);
                }
            }
        }

        // Status filter (handle multiple statuses)
        if (status) {
            let statusArray: number[] = [];

            // Check if status is a string and split it, else assume it's already an array
            if (typeof status === 'string') {
                statusArray = status.split(',').map(Number).filter(id => !isNaN(id));
            } else if (Array.isArray(status)) {
                statusArray = status.map(Number).filter(id => !isNaN(id));
            }

            if (statusArray.length > 0) {
                conditions.push(sql`${schema.hackathonBlockchain.status_id} IN (${sql.join(statusArray, sql`, `)})`);
            }
        }

        // Price filter
        if (price) {
            conditions.push(sql`${schema.hackathonBlockchain.total_prize} <= ${Number(price)}`);
        }



        console.log("Generated conditions:", conditions);

        // Build and execute query with sorting
        const query = db.select().from(schema.hackathonBlockchain);

        if (conditions.length > 0) {
            query.where(sql.join(conditions, sql` AND `));
        }

        // Apply sorting based on sortBy parameter
        switch (sortby) {
            case 'newest':
                query.orderBy(desc(schema.hackathonBlockchain.start_date));
                break;
            case 'oldest':
                query.orderBy(asc(schema.hackathonBlockchain.start_date));
                break;
            case 'prize_high':
                query.orderBy(sql`${schema.hackathonBlockchain.total_prize} IS NULL ASC, ${schema.hackathonBlockchain.total_prize} DESC NULLS LAST`);
                break;
            case 'prize_low':
                query.orderBy(sql`${schema.hackathonBlockchain.total_prize} IS NULL ASC, ${schema.hackathonBlockchain.total_prize} ASC NULLS LAST`);
                break;
            case 'start_date':
                query.orderBy(asc(schema.hackathonBlockchain.start_date));
                break;
            case 'end_date':
                query.orderBy(sql`COALESCE(${schema.hackathonBlockchain.extended_date}, ${schema.hackathonBlockchain.end_date}) ASC`);
                break;
            default:
                query.orderBy(desc(schema.hackathonBlockchain.id));
        }

        // Add secondary sort by id for consistency
        // query.orderBy(desc(schema.hackathonBlockchain.id));

        const hackathons = await query.limit(limit + 1);

        // Check if there's a next page
        const hasMore = hackathons.length > limit;

        // Remove the extra fetched item if exists
        const limitedHackathons = hasMore ? hackathons.slice(0, limit) : hackathons;

        // Log raw database results
        console.log("Raw database results:", {
            count: limitedHackathons.length,
            firstRecord: limitedHackathons[0] ? {
                id: limitedHackathons[0].id,
                hackathon_url: limitedHackathons[0].hackathon_url,
                title: limitedHackathons[0].title,
                location: limitedHackathons[0].location,
                submission_periods: limitedHackathons[0].submission_periods
            } : null
        });

        // Validate the data using Zod schema
        const validatedHackathons = limitedHackathons.map(hackathon => {
            try {
                const parsed = hackathonSchema.parse(hackathon);
                return parsed;
            } catch (error) {
                if (error instanceof Error) {
                    const errorDetails = {
                        message: error.message,
                        stack: error.stack,
                        hackathonData: JSON.stringify(hackathon, null, 2),
                        validationErrors: error instanceof z.ZodError ? error.errors.map(err => ({
                            path: err.path.join('.'),
                            message: err.message,
                            code: err.code
                        })) : 'Not a Zod error'
                    };
                    console.error("Validation error details:", JSON.stringify(errorDetails, null, 2));
                }
                throw error;
            }
        }) as Hackathon[];

        // Determine the next cursor
        console.log("Validated hackathon data:", JSON.stringify(validatedHackathons, null, 2));

        const nextCursor = hasMore ? limitedHackathons[limitedHackathons.length - 1].id.toString() : null;

        return res.status(200).json({
            data: validatedHackathons,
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

export async function getHackathonById(
    req: Request<{ id: string }>,
    res: Response<ApiResponse>
) {
    try {
        const id = Number(req.params.id);

        if (isNaN(id)) {
            return res.status(400).json({
                error: "Bad Request",
                message: "Invalid ID format"
            });
        }

        const hackathon = await db
            .select()
            .from(schema.hackathonBlockchain)
            .where(eq(schema.hackathonBlockchain.id, id))
            .limit(1);

        if (!hackathon.length) {
            return res.status(404).json({
                error: "Not Found",
                message: "Hackathon not found"
            });
        }

        const validatedHackathon = hackathonSchema.parse({
            ...hackathon[0],
            id: Number(hackathon[0].id),
            start_date: hackathon[0].start_date,
            end_date: hackathon[0].end_date,
            extended_date: hackathon[0].extended_date,
            created_at: hackathon[0].created_at,
            updated_at: hackathon[0].updated_at,
            thumbnail_url: hackathon[0].thumbnail_url,
            total_prize: hackathon[0].total_prize,
            organizer_name: hackathon[0].organizer_name,
            price_list: hackathon[0].price_list,
            category_tags: hackathon[0].category_tags,
            submission_periods: hackathon[0].submission_periods,
            schedule: hackathon[0].schedule
        });

        return res.status(200).json({
            data: [validatedHackathon]
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({
            error: "Internal Server Error",
            message: error instanceof Error ? error.message : "Unknown error occurred"
        });
    }
}

export async function getActiveHackathons(
    req: Request,
    res: Response<ApiResponse>
) {
    try {
        // Update statuses before fetching
        await updateHackathonStatuses();

        const currentDate = new Date().toISOString();
        const { keyword } = req.query;

        // Build conditions array
        const conditions = [
            // Base condition for active hackathons using status_id
            sql`${schema.hackathonBlockchain.status_id} = 1`
        ];

        // Keyword search
        if (keyword) {
            conditions.push(sql`(
                ${schema.hackathonBlockchain.title} ILIKE ${'%' + keyword + '%'} OR
                ${schema.hackathonBlockchain.description} ILIKE ${'%' + keyword + '%'} OR
                ${schema.hackathonBlockchain.organizer_name} ILIKE ${'%' + keyword + '%'} OR
                ${schema.hackathonBlockchain.hackathon_url} ILIKE ${'%' + keyword + '%'}
            )`);
        }

        const hackathons = await db
            .select()
            .from(schema.hackathonBlockchain)
            .where(sql.join(conditions, sql` AND `))
            .orderBy(asc(schema.hackathonBlockchain.start_date))
            .limit(10);

        const validatedHackathons = hackathons.map(hackathon =>
            hackathonSchema.parse({
                ...hackathon,
                start_date: hackathon.start_date,
                end_date: hackathon.end_date,
                extended_date: hackathon.extended_date,
                created_at: hackathon.created_at,
                updated_at: hackathon.updated_at,
                thumbnail_url: hackathon.thumbnail_url,
                total_prize: hackathon.total_prize,
                organizer_name: hackathon.organizer_name,
                price_list: hackathon.price_list,
                category_tags: hackathon.category_tags,
                submission_periods: hackathon.submission_periods,
                schedule: hackathon.schedule
            })
        );

        return res.status(200).json({
            data: validatedHackathons
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({
            error: "Internal Server Error",
            message: error instanceof Error ? error.message : "Unknown error occurred"
        });
    }
}

export async function getAllActiveHackathons(
    req: Request,
    res: Response<ApiResponse>
) {
    try {
        // Update statuses before fetching
        await updateHackathonStatuses();

        const { keyword } = req.query;

        // Build conditions array
        const conditions = [
            // Base condition for active hackathons using status_id
            sql`${schema.hackathonBlockchain.status_id} = 1`
        ];

        // Keyword search
        if (keyword) {
            conditions.push(sql`(
                ${schema.hackathonBlockchain.title} ILIKE ${'%' + keyword + '%'} OR
                ${schema.hackathonBlockchain.description} ILIKE ${'%' + keyword + '%'} OR
                ${schema.hackathonBlockchain.organizer_name} ILIKE ${'%' + keyword + '%'} OR
                ${schema.hackathonBlockchain.hackathon_url} ILIKE ${'%' + keyword + '%'}
            )`);
        }

        const hackathons = await db
            .select()
            .from(schema.hackathonBlockchain)
            .where(sql.join(conditions, sql` AND `))
            .orderBy(asc(schema.hackathonBlockchain.start_date));

        const validatedHackathons = hackathons.map(hackathon =>
            hackathonSchema.parse({
                ...hackathon,
                start_date: hackathon.start_date,
                end_date: hackathon.end_date,
                extended_date: hackathon.extended_date,
                created_at: hackathon.created_at,
                updated_at: hackathon.updated_at,
                thumbnail_url: hackathon.thumbnail_url,
                total_prize: hackathon.total_prize,
                organizer_name: hackathon.organizer_name,
                price_list: hackathon.price_list || [],
                category_tags: hackathon.category_tags || [],
                submission_periods: hackathon.submission_periods,
                schedule: hackathon.schedule || []
            })
        );

        return res.status(200).json({
            data: validatedHackathons
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({
            error: "Internal Server Error",
            message: error instanceof Error ? error.message : "Unknown error occurred"
        });
    }
}

export async function getAllHackathonsForSitemap(
    req: Request,
    res: Response
) {
    try {
        // Select only fields needed for sitemap
        const hackathons = await db
            .select({
                id: schema.hackathonBlockchain.id,
                title: schema.hackathonBlockchain.title,
                hackathon_url: schema.hackathonBlockchain.hackathon_url,
                thumbnail_url: schema.hackathonBlockchain.thumbnail_url,
                end_date: schema.hackathonBlockchain.end_date,
                extended_date: schema.hackathonBlockchain.extended_date,
                updated_at: schema.hackathonBlockchain.updated_at,
            })
            .from(schema.hackathonBlockchain)
            .orderBy(desc(schema.hackathonBlockchain.updated_at));

        return res.status(200).json({
            data: hackathons
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({
            error: "Internal Server Error",
            message: error instanceof Error ? error.message : "Unknown error occurred"
        });
    }
}






