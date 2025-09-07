import { Request, Response } from "express";
import { db } from "../database";
import { schema } from "../database/schema";
import { sql } from "drizzle-orm";
import { eq } from "drizzle-orm";

type ReferenceResponse = {
    data: any[];
} | {
    error: string;
    message: string;
}

export async function getLocations(req: Request, res: Response<ReferenceResponse>) {
    try {
        const locations = await db
            .select({
                id: schema.locations.id,
                name: schema.locations.location
            })
            .from(schema.locations)
            .innerJoin(
                schema.hackathonBlockchain,
                eq(schema.locations.id, schema.hackathonBlockchain.location_id)
            )
            .where(sql`
                ${schema.locations.id} IS NOT NULL AND 
                ${schema.locations.location} IS NOT NULL AND
                TRIM(${schema.locations.location}) != ''
            `)
            .groupBy(schema.locations.id, schema.locations.location)
            .orderBy(schema.locations.location);

        // Process locations to keep only one version (the shortest) of each location
        const processedLocations = locations
            .filter(loc => loc.name && loc.name.trim() !== '' && loc.name !== '-')
            .reduce((acc: typeof locations, curr) => {
                // Get base city name (before first comma)
                const currCity = curr.name.split(',')[0].trim().toLowerCase();

                // Find if we already have this city
                const existingLocation = acc.find(loc =>
                    loc.name.split(',')[0].trim().toLowerCase() === currCity
                );

                if (!existingLocation) {
                    acc.push(curr);
                } else if (curr.name.length < existingLocation.name.length) {
                    // Replace with shorter version
                    const index = acc.indexOf(existingLocation);
                    acc[index] = curr;
                }

                return acc;
            }, [])
            .sort((a, b) => {
                const aName = a.name.trim();
                const bName = b.name.trim();

                // Check if either name starts with special characters or numbers
                const aStartsWithSpecial = /^[-]/.test(aName);
                const bStartsWithSpecial = /^[-]/.test(bName);
                const aStartsWithNumber = /^\d/.test(aName);
                const bStartsWithNumber = /^\d/.test(bName);

                // Special characters go last
                if (aStartsWithSpecial && !bStartsWithSpecial) return 1;
                if (!aStartsWithSpecial && bStartsWithSpecial) return -1;

                // Numbers go before special characters but after letters
                if (aStartsWithNumber && !bStartsWithNumber && !bStartsWithSpecial) return 1;
                if (!aStartsWithNumber && bStartsWithNumber && !aStartsWithSpecial) return -1;

                // Normal alphabetical sort
                return aName.localeCompare(bName);
            });


        return res.status(200).json({
            data: processedLocations
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({
            error: "Internal Server Error",
            message: error instanceof Error ? error.message : "Unknown error occurred"
        });
    }
}

export async function getStatuses(req: Request, res: Response<ReferenceResponse>) {
    try {
        const statuses = await db
            .select({
                id: schema.hackathonStatus.id,
                name: schema.hackathonStatus.name
            })
            .from(schema.hackathonStatus)
            .orderBy(schema.hackathonStatus.name);

        return res.status(200).json({
            data: statuses
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({
            error: "Internal Server Error",
            message: error instanceof Error ? error.message : "Unknown error occurred"
        });
    }
}

export async function getCategories(req: Request, res: Response<ReferenceResponse>) {
    try {
        const categories = await db
            .select({
                id: schema.categories.id,
                name: schema.categories.name
            })
            .from(schema.categories)
            .innerJoin(
                schema.hackathonBlockchain,
                eq(schema.categories.id, schema.hackathonBlockchain.category_id)
            )
            .groupBy(schema.categories.id, schema.categories.name)
            .orderBy(schema.categories.name);

        return res.status(200).json({
            data: categories
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({
            error: "Internal Server Error",
            message: error instanceof Error ? error.message : "Unknown error occurred"
        });
    }
}

/* Job References */

export async function getJobCategories(req: Request, res: Response<ReferenceResponse>) {
    try {
        const categories = await db
            .select({
                id: schema.categories.id,
                name: schema.categories.name
            })
            .from(schema.categories)
            .innerJoin(
                schema.jobs,
                eq(schema.categories.id, schema.jobs.category_id)
            )
            .groupBy(schema.categories.id, schema.categories.name)
            .orderBy(schema.categories.name);

        return res.status(200).json({
            data: categories
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({
            error: "Internal Server Error",
            message: error instanceof Error ? error.message : "Unknown error occurred"
        });
    }
}

export async function getJobLocations(req: Request, res: Response<ReferenceResponse>) {
    try {
        const locations = await db
            .select({
                id: schema.locations.id,
                name: schema.locations.location
            })
            .from(schema.locations)
            .innerJoin(
                schema.jobs,
                eq(schema.locations.id, schema.jobs.location_id)
            )
            .where(sql`
                ${schema.locations.id} IS NOT NULL AND 
                ${schema.locations.location} IS NOT NULL AND
                TRIM(${schema.locations.location}) != ''
            `)
            .groupBy(schema.locations.id, schema.locations.location)
            .orderBy(schema.locations.location);

        // Process locations to keep only one version (the shortest) of each location
        const processedLocations = locations
            .filter(loc => loc.name && loc.name.trim() !== '' && loc.name !== '-')
            .reduce((acc: typeof locations, curr) => {

                if (/^\([A-Z]{2}\)$/.test(curr.name)) {
                    return acc;
                }

                let currCity = curr.name.split(',')[0].trim();
                const cityParts = curr.name.split(',').map(part => part.trim());
                const cities = cityParts.filter(part => {
                    // Keep only parts that are not state abbreviations or common terms
                    return !part.match(/^\([A-Z]{2}\)$/) &&
                        !['Remote', 'Onsite', 'Offsite', '-'].includes(part);
                });

                if (cities.length === 0) return acc; // Skip if no valid city found

                // Use the first valid city for comparison
                currCity = cities[0];
                const existingLocation = acc.find(loc =>
                    loc.name.split(',')[0].trim().toLowerCase() === currCity
                );


                if (!existingLocation) {
                    acc.push(curr);
                } else if (curr.name.length < existingLocation.name.length) {
                    const index = acc.indexOf(existingLocation);
                    acc[index] = curr;
                }

                return acc;
            }, [])
            .sort((a, b) => a.name.localeCompare(b.name));

        return res.status(200).json({
            data: processedLocations
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({
            error: "Internal Server Error",
            message: error instanceof Error ? error.message : "Unknown error occurred"
        });
    }
}

// Job Types (Full-time/Part-time)
export async function getJobTypes(req: Request, res: Response<ReferenceResponse>) {
    try {
        const jobTypes = await db
            .select({
                id: schema.jobType.id,
                name: schema.jobType.name
            })
            .from(schema.jobType)
            .innerJoin(
                schema.jobs,
                eq(schema.jobType.id, schema.jobs.job_type_id)
            )
            .groupBy(schema.jobType.id, schema.jobType.name)
            .orderBy(schema.jobType.name);

        return res.status(200).json({
            data: jobTypes
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({
            error: "Internal Server Error",
            message: error instanceof Error ? error.message : "Unknown error occurred"
        });
    }
}

// Job Category Types (Job/Internship/Gigs)
export async function getAllCategoryTypes(req: Request, res: Response<ReferenceResponse>) {
    try {
        const categoryTypes = await db
            .select({
                id: schema.jobCategory.id,
                name: schema.jobCategory.name
            })
            .from(schema.jobCategory)
            .innerJoin(
                schema.jobs,
                eq(schema.jobCategory.id, schema.jobs.category_type_id)
            )
            .groupBy(schema.jobCategory.id, schema.jobCategory.name)
            .orderBy(schema.jobCategory.name);

        return res.status(200).json({
            data: categoryTypes
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({
            error: "Internal Server Error",
            message: error instanceof Error ? error.message : "Unknown error occurred"
        });
    }
}

/* Resources References */

export async function getResourcesCategories(req: Request, res: Response<ReferenceResponse>) {
    try {
        const categories = await db
            .select({
                id: schema.categories.id,
                name: schema.categories.name,
            })
            .from(schema.categories)
            .innerJoin(
                schema.resources,
                eq(schema.categories.id, schema.resources.category_id)
            )
            .groupBy(schema.categories.id, schema.categories.name)
            .orderBy(schema.categories.name);

        return res.status(200).json({ data: categories });
    } catch (error) {
        console.error(error);
        return res.status(500).json({
            error: "Internal Server Error",
            message: error instanceof Error ? error.message : "Unknown error occurred",
        });
    }
}

export async function getResourcesTypes(req: Request, res: Response<ReferenceResponse>) {
    try {
        const types = await db
            .select({
                id: schema.resourcesTypes.id,
                name: schema.resourcesTypes.name,
            })
            .from(schema.resourcesTypes)
            .orderBy(schema.resourcesTypes.name);

        return res.status(200).json({ data: types });
    } catch (error) {
        console.error(error);
        return res.status(500).json({
            error: "Internal Server Error",
            message: error instanceof Error ? error.message : "Unknown error occurred",
        });
    }
}

export async function getResourcesPriceTypes(req: Request, res: Response<ReferenceResponse>) {
    try {
        const prices = await db
            .select({
                id: schema.price.id,
                name: schema.price.name,
            })
            .from(schema.price)
            .orderBy(schema.price.name);

        return res.status(200).json({ data: prices });
    } catch (error) {
        console.error(error);
        return res.status(500).json({
            error: "Internal Server Error",
            message: error instanceof Error ? error.message : "Unknown error occurred",
        });
    }
}

export async function getResourcesDifficultyLevels(req: Request, res: Response<ReferenceResponse>) {
    try {
        const levels = await db
            .select({
                id: schema.difficultyLevel.id,
                name: schema.difficultyLevel.name,
            })
            .from(schema.difficultyLevel)
            .orderBy(schema.difficultyLevel.name);

        return res.status(200).json({ data: levels });
    } catch (error) {
        console.error(error);
        return res.status(500).json({
            error: "Internal Server Error",
            message: error instanceof Error ? error.message : "Unknown error occurred",
        });
    }
}
export async function getResourcesLanguages(req: Request, res: Response<ReferenceResponse>) {
    try {
        const languages = await db
            .select({
                id: schema.languages.id,
                name: schema.languages.name,
            })
            .from(schema.languages)
            .orderBy(schema.languages.name);

        return res.status(200).json({ data: languages });
    } catch (error) {
        console.error(error);
        return res.status(500).json({
            error: "Internal Server Error",
            message: error instanceof Error ? error.message : "Unknown error occurred",
        });
    }
}
