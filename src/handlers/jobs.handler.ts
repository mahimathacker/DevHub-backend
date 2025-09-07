import { Request, Response } from "express";
import { db } from "../database";
import { schema } from "../database/schema";
import { desc, eq, asc } from "drizzle-orm";
import { sql } from "drizzle-orm";
import { ApiResponse, jobSchema, PaginatedApiResponse } from "../models/jobs.model";


export async function getJobs(
    req: Request,
    res: Response<PaginatedApiResponse>
) {
    try {
        const limit = Math.max(Number(req.query.limit) || 10, 1);
        const cursor = req.query.cursor ? Number(req.query.cursor) : null;
        const {
            keyword,
            job_type,
            category,
            location,
            sortby,
            category_type,
            salary
        } = req.query;

        const conditions = [];

        if (cursor) {
            conditions.push(sql`${schema.jobs.id} < ${cursor}`);
        }

        if (keyword) {
            conditions.push(sql`(
                ${schema.jobs.title} ILIKE ${'%' + keyword + '%'} OR
                ${schema.jobs.company_name} ILIKE ${'%' + keyword + '%'} OR
                ${schema.jobs.job_summary} ILIKE ${'%' + keyword + '%'} OR
                ${schema.jobs.requirements} ILIKE ${'%' + keyword + '%'} OR
                ${schema.jobs.responsibilities} ILIKE ${'%' + keyword + '%'}
            )`);
        }

        if (job_type) {
            let jobTypesArray: number[] = [];

            // Check if job_type is a string and split it, else assume it's already an array
            if (typeof job_type === 'string') {
                jobTypesArray = job_type.split(',').map(Number);  // Convert to array of numbers
            } else if (Array.isArray(job_type)) {
                jobTypesArray = job_type.map(Number);  // In case it's already an array
            }

            if (jobTypesArray.length > 0) {
                conditions.push(sql`${schema.jobs.job_type_id} IN (${sql.join(jobTypesArray, sql`, `)})`);
            }
        }

        if (category) {
            let categoriesArray: number[] = [];

            // Check if category is a string and split it, else assume it's already an array
            if (typeof category === 'string') {
                categoriesArray = category.split(',').map(Number);  // Convert to array of numbers
            } else if (Array.isArray(category)) {
                categoriesArray = category.map(Number);  // In case it's already an array
            }

            if (categoriesArray.length > 0) {
                conditions.push(sql`${schema.jobs.category_id} IN (${sql.join(categoriesArray, sql`, `)})`);
            }
        }

        if (category_type) {
            let categoryTypeArray: number[] = [];
            if (typeof category_type === 'string') {
                categoryTypeArray = category_type.split(',').map(Number);
            } else if (Array.isArray(category_type)) {
                categoryTypeArray = category_type.map(Number);
            }
            if (categoryTypeArray.length > 0) {
                conditions.push(sql`${schema.jobs.category_type_id} IN (${sql.join(categoryTypeArray, sql`, `)})`);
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
                        name: schema.jobs.location
                    })
                    .from(schema.jobs)
                    .where(sql`${schema.jobs.location_id} IN (${sql.join(locationsArray, sql`, `)})`);

                // Extract base city names
                const baseCityNames = selectedLocations.map(loc =>
                    loc.name.split(',')[0].trim().toLowerCase()
                );

                if (baseCityNames.length > 0) {
                    // Find all hackathons where location starts with any of these city names
                    conditions.push(sql`
                        LOWER(SPLIT_PART(${schema.jobs.location}, ',', 1)) IN (${sql.join(
                        baseCityNames.map(city => sql`${city}`),
                        sql`, `
                    )
                        })
                    `);
                }
            }
        }

        // Add salary range filter
        if (salary) {
            const minSalaryValue = Number(salary);
            if (!isNaN(minSalaryValue)) {
                conditions.push(sql`
                    (
                        CASE 
                            -- Match '$246k - $290k' → extract 246 → *1000 → compare
                            WHEN ${schema.jobs.salary_range} ~ '^\\$?\\d+k' THEN 
                                (CAST(REGEXP_REPLACE(SUBSTRING(${schema.jobs.salary_range} FROM '^\\$?(\\d+)k'), '[^0-9]', '', 'g') AS INTEGER) * 1000) >= ${minSalaryValue}
        
                            -- Match '$50,000 - $70,000' → extract 50000 → compare
                            WHEN ${schema.jobs.salary_range} ~ '^\\$?\\d+' THEN 
                                CAST(REGEXP_REPLACE(SUBSTRING(${schema.jobs.salary_range} FROM '^\\$?(\\d+)'), '[^0-9]', '', 'g') AS INTEGER) >= ${minSalaryValue}
        
                            ELSE false 
                        END
                    )
                `);
            }
        }


        const query = db.select().from(schema.jobs);

        if (conditions.length > 0) {
            query.where(sql.join(conditions, sql` AND `));
        }

        // Add salary-based sorting options
        switch (sortby) {
            case 'newest':
                query.orderBy(desc(schema.jobs.created_at));
                break;
            case 'oldest':
                query.orderBy(asc(schema.jobs.created_at));
                break;
            case 'salary_high':
                query.orderBy(sql`
                        CASE 
                            -- Handle salary ranges in the format '$70k - $110k'
                            WHEN ${schema.jobs.salary_range} ~ '^\\$?\\d+k - \\$?\\d+k$' THEN
                                CAST(REGEXP_REPLACE(SUBSTRING(${schema.jobs.salary_range} from '^\\$?(\\d+)k'), '[^0-9]', '', 'g') AS INTEGER) * 1000
                            -- Handle salaries in the format '$50,000' or '50000'
                            WHEN ${schema.jobs.salary_range} ~ '^\\$?\\d+' THEN 
                                CAST(REGEXP_REPLACE(SUBSTRING(${schema.jobs.salary_range} from '^\\$?(\\d+)'), '[^0-9]', '', 'g') AS INTEGER)
                            ELSE 0 -- If no valid salary, assume 0
                        END DESC NULLS LAST
                    `);
                break;

            case 'salary_low':
                query.orderBy(sql`
                        CASE 
                            -- Handle salary ranges in the format '$70k - $110k'
                            WHEN ${schema.jobs.salary_range} ~ '^\\$?\\d+k - \\$?\\d+k$' THEN
                                CAST(REGEXP_REPLACE(SUBSTRING(${schema.jobs.salary_range} from '^\\$?(\\d+)k'), '[^0-9]', '', 'g') AS INTEGER) * 1000
                            -- Handle salaries in the format '$50,000' or '50000'
                            WHEN ${schema.jobs.salary_range} ~ '^\\$?\\d+' THEN 
                                CAST(REGEXP_REPLACE(SUBSTRING(${schema.jobs.salary_range} from '^\\$?(\\d+)'), '[^0-9]', '', 'g') AS INTEGER)
                            ELSE 0 -- If no valid salary, assume 0
                        END ASC NULLS LAST
                    `);
                break;

            default:
                query.orderBy(desc(schema.jobs.id));
        }

        const jobs = await query.limit(limit + 1);

        const hasMore = jobs.length > limit;

        const limitedJobs = hasMore ? jobs.slice(0, limit) : jobs;

        const validatedJobs = limitedJobs.map(job =>
            jobSchema.parse({
                ...job,
                tags: job.tags || [],
                created_at: job.created_at,
                updated_at: job.updated_at
            })
        );


        const nextCursor = hasMore ? limitedJobs[limitedJobs.length - 1].id.toString() : null;

        return res.status(200).json({
            data: validatedJobs,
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

export async function getLatestJobs(
    req: Request,
    res: Response<ApiResponse>
) {
    try {
        const { keyword } = req.query;

        // Build base query
        const query = db.select().from(schema.jobs);

        // Add conditions if keyword exists
        if (keyword) {
            query.where(sql`(
                ${schema.jobs.title} ILIKE ${'%' + keyword + '%'} OR
                ${schema.jobs.company_name} ILIKE ${'%' + keyword + '%'} OR
                ${schema.jobs.job_summary} ILIKE ${'%' + keyword + '%'} OR
                ${schema.jobs.requirements} ILIKE ${'%' + keyword + '%'} OR
                ${schema.jobs.responsibilities} ILIKE ${'%' + keyword + '%'}
            )`);
        }

        // Execute query with order and limit
        const jobs = await query
            .orderBy(desc(schema.jobs.created_at))
            .limit(10);

        const validatedJobs = jobs.map(job =>
            jobSchema.parse({
                ...job,
                title: job.title,
                company_name: job.company_name,
                company_site: job.company_site,
                company_logo: job.company_logo,
                location: job.location,
                location_id: job.location_id,
                category_id: job.category_id,
                job_type_id: job.job_type_id,
                category_type_id: job.category_type_id,
                salary_range: job.salary_range,
                apply_url: job.apply_url,
                job_summary: job.job_summary,
                requirements: job.requirements,
                responsibilities: job.responsibilities,
                tags: job.tags || [],
                created_at: job.created_at,
                updated_at: job.updated_at
            })
        );

        return res.status(200).json({
            data: validatedJobs
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({
            error: "Internal Server Error",
            message: error instanceof Error ? error.message : "Unknown error occurred"
        });
    }
}

export async function getJobById(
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

        const job = await db
            .select()
            .from(schema.jobs)
            .where(eq(schema.jobs.id, id))
            .limit(1);

        if (!job.length) {
            return res.status(404).json({
                error: "Not Found",
                message: "Job not found"
            });
        }

        const validatedJob = jobSchema.parse({
            ...job[0],
            id: Number(job[0].id),
            title: job[0].title,
            company_name: job[0].company_name,
            company_site: job[0].company_site,
            company_logo: job[0].company_logo,
            location: job[0].location,
            location_id: job[0].location_id,
            category_id: job[0].category_id,
            job_type_id: job[0].job_type_id,
            category_type_id: job[0].category_type_id,
            salary_range: job[0].salary_range,
            apply_url: job[0].apply_url,
            job_summary: job[0].job_summary,
            requirements: job[0].requirements,
            responsibilities: job[0].responsibilities,
            tags: job[0].tags || [],
            created_at: job[0].created_at,
            updated_at: job[0].updated_at
        });

        return res.status(200).json({
            data: [validatedJob]
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({
            error: "Internal Server Error",
            message: error instanceof Error ? error.message : "Unknown error occurred"
        });
    }
}

export async function getAllJobsForSitemap(
    req: Request,
    res: Response
) {
    try {
        const jobs = await db.select({
            id: schema.jobs.id,
            title: schema.jobs.title,
            company_name: schema.jobs.company_name,
            apply_url: schema.jobs.apply_url,
            company_logo: schema.jobs.company_logo,
            created_at: schema.jobs.created_at,
            updated_at: schema.jobs.updated_at
        })
            .from(schema.jobs)
            .orderBy(desc(schema.jobs.updated_at));


        return res.status(200).json({
            data: jobs
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({
            error: "Internal Server Error",
            message: error instanceof Error ? error.message : "Unknown error occurred"
        });
    }
}
