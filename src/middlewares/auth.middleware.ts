import { Request, Response, NextFunction } from "express";
import { createSupabaseClient } from "../utils/supabaseClient";
import { AuthUser } from "../types";

declare global {
    namespace Express {
        interface Request {
            user?: AuthUser;
        }
    }
}

export const verifySupabaseToken = (
    req: Request,
    res: Response,
    next: NextFunction
): void => {
    const authHeader = req.headers.authorization?.split(' ')[1];
    const cookieToken = req.cookies.accessToken;
    const token = authHeader || cookieToken;

    if (!token) {
        res.status(401).json({
            success: false,
            error: 'Authentication required',
            message: 'You need to log in to access this content',
            code: 'AUTH_REQUIRED'
        });
        return;
    }

    const supabase = createSupabaseClient({ req, res });

    supabase.auth.getUser(token)
        .then(({ data, error }) => {
            if (error || !data?.user) {
                res.status(401).json({
                    success: false,
                    error: 'Authentication failed',
                    message: 'Your session has expired or is invalid. Please log in again',
                    code: 'AUTH_INVALID'
                });
                return;
            }

            // Assign user to request object with our custom type
            req.user = {
                id: data.user.id,
                email: data.user.email
            };
            next();
        })
        .catch((error) => {
            console.error('Authentication error:', error);
            res.status(500).json({
                success: false,
                error: 'Server error',
                message: 'An error occurred during authentication. Please try again later',
                code: 'AUTH_ERROR'
            });
        });
};