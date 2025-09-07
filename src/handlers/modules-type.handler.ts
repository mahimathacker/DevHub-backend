import { db } from "../database";
import { schema } from "../database/schema";
import { Request, Response } from "express";

export async function getModulesTypes(req: Request, res: Response) {
    try {
        const modulesTypes = await db.select().from(schema.modulesTypes);
        return res.status(200).json({
            success: true,
            data: modulesTypes
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            error: "Internal server error"
        });
    }
}