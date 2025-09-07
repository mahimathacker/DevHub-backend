import { Request, Response } from "express";
import { emailPasswordSignUpSchema, emailPasswordSignInSchema, updateProfileSchema, usernameSchema } from "../models/auth.model";
import { createSupabaseClient } from "../utils/supabaseClient";
import { User } from '@supabase/supabase-js'
import { users } from "../database/migrations/001-create-hackathons-blockchain-table";
import { eq, sql } from "drizzle-orm";
import { db } from "../database";
import { serialize } from "cookie";
import { uploadToS3Stream } from "./upload-image.handler";
import { env } from "../utils/env";

interface AuthenticatedRequest extends Request {
    user: User;
}

interface UserMetadata {
    username?: string;
    name?: string;
    bio?: string;
    location?: string;
    website?: string;
    x?: string;
    linkedin?: string;
    github?: string;
    farcaster?: string;
    telegram?: string;
    studentStatus?: string;
    university?: string;
    company?: string;
    jobInterest?: string;
    years?: string;
    skills?: string[];
    hasExperience?: string;
    experienceLevel?: string;
    avatar_url?: string;
}

const isProduction = process.env.NODE_ENV === 'production';
const cookieDomain = isProduction ? '.blockchainhq.xyz' : '.localhost';

export const getExistingUser = async (email: string) => {
    const normalizedEmail = email.toLowerCase();

    const usersdata = await db
        .select({
            confirmationSent: sql`auth.users.confirmation_sent_at`,
            confirmedAt: sql`auth.users.email_confirmed_at`,
            userId: users.id,
        })
        .from(users)
        .where(eq(users.email, normalizedEmail));
    console.log("usersdata", usersdata);
    if (usersdata.length > 0) {
        return usersdata[0];
    } else {
        return null;
    }
};
export const deleteUser = async (email: string) => {
    await db.delete(users).where(eq(users.email, email));
};

const generateUniqueUsername = async (email: string, req: Request, res: Response): Promise<string> => {
    const supabase = createSupabaseClient({ req, res });
    const baseUsername = email.split('@')[0].toLowerCase().replace(/[^a-z0-9]/g, '');
    let username = baseUsername;
    let counter = 1;
    let isUnique = false;

    while (!isUnique) {
        // Check if username exists in user metadata
        const { data: existingUsers } = await supabase
            .from('users')
            .select('id')
            .eq('user_metadata->username', username);

        if (!existingUsers || existingUsers.length === 0) {
            isUnique = true;
        } else {
            username = `${baseUsername}${counter}`;
            counter++;
        }
    }

    return username;
};

export async function signUpHandler(req: Request, res: Response) {
    try {
        const parseResult = emailPasswordSignUpSchema.safeParse(req.body);

        if (!parseResult.success) {
            const errors = parseResult.error.errors.map(err => ({
                field: err.path.join('.'),
                message: err.message
            }));
            return res.status(400).json({
                success: false,
                error: 'Validation failed',
                details: errors
            });
        }

        const { email, password, name } = parseResult.data;
        const normalizedEmail = email.toLowerCase();

        const supabase = createSupabaseClient({ req, res });

        const existingUser = await getExistingUser(normalizedEmail);
        if (existingUser) {
            if (existingUser.confirmedAt === null) {
                // User is not confitmed at, get confirmation sent time
                const confirmationSentTime = new Date(
                    existingUser.confirmationSent as Date
                );

                // Check if the expiration time has passed
                const currentTime = new Date();
                const expirationTime = new Date(
                    confirmationSentTime.getTime() +
                    24 * 60 * 60 * 1000
                );

                if (currentTime > expirationTime) {
                    await deleteUser(email.toLowerCase());
                } else {
                    res
                        .status(400)
                        .json(
                            {
                                success: false,
                                message: "Please confirm your email address or wait for 24 hours.",
                            }
                        );
                    return;
                }
            } else {
                res
                    .status(400)
                    .json({
                        success: false,
                        error: "User already exists, Please login",
                    });
                return;
            }
        }

        // Generate unique username with req and res objects
        const username = await generateUniqueUsername(normalizedEmail, req, res);

        // Validate the generated username
        const usernameValidation = usernameSchema.safeParse({ username });
        if (!usernameValidation.success) {
            const errors = usernameValidation.error.errors.map(err => ({
                field: 'username',
                message: err.message
            }));
            return res.status(400).json({
                success: false,
                error: 'Username validation failed',
                details: errors
            });
        }

        const { data, error } = await supabase.auth.signUp({
            email: normalizedEmail,
            password,
            options: {
                data: {
                    name,
                    username
                }
            }
        });

        console.log("Supabase signup response:", { data, error });


        if (error) {
            return res.status(400).json({ success: false, error: error.message });
        }

        return res.status(201).json({
            success: true,
            message: 'User registered successfully',
            user: data.user,
            session: data.session
        });

    } catch (error) {
        console.error('SignUp error:', error);
        return res.status(500).json({
            success: false,
            message: 'An error occurred during registration'
        });
    }
}

export async function loginWithEmailPassword(req: Request, res: Response) {
    try {
        const parseResult = emailPasswordSignInSchema.safeParse(req.body);
        if (!parseResult.success) {
            return res.status(400).json({ error: 'Invalid email or password format' })
        }
        const { email, password, rememberMe } = parseResult.data;
        const supabase = createSupabaseClient({ req, res });
        const { data, error } = await supabase.auth.signInWithPassword({
            email,
            password
        })
        if (error) {
            let errorMessage = "An unexpected error occurred";
            if (error.message === "Invalid login credentials") {
                errorMessage = "Incorrect email or password. Please try again.";
            } else if (error.message.includes("Email not confirmed")) {
                errorMessage = "Please verify your email before logging in.";
            } else if (error.message.includes("Rate limit")) {
                errorMessage = "Too many login attempts. Please try again later.";
            } else {
                console.error("Login error:", error);
                errorMessage = "An unexpected error occurred. Please try again later.";
            }
            console.error('Supabase sign-in error:', errorMessage);

            return res.status(401).json({ success: false, error: errorMessage })
        }
        const maxAge = rememberMe ? 60 * 60 * 24 * 7 : 60 * 60 * 1;
        res.setHeader('Set-Cookie', [
            serialize('accessToken', data.session.access_token, {
                domain: cookieDomain,
                httpOnly: true,
                secure: true,
                path: '/',
                sameSite: 'none',
                maxAge
            }),
            serialize('refreshToken', data.session.refresh_token, {
                domain: cookieDomain,
                httpOnly: true,
                secure: true,
                path: '/',
                sameSite: 'none',
                maxAge
            }),
            serialize('userInfo', JSON.stringify(data.session.user), {
                domain: cookieDomain,
                httpOnly: true,
                secure: true,
                path: '/',
                sameSite: 'none',
                maxAge
            })
        ])
        return res.status(200).json({
            success: true,
            message: 'Login successful',
            user: data.user,
            session: data.session
        });

    } catch (error) {
        console.error('Login error:', error);
        return res.status(500).json({
            success: false,
            error: 'An error occurred during login'
        });
    }
}

export async function loginWithGoogle(req: Request, res: Response) {
    try {
        const supabase = createSupabaseClient({ req, res });
        // Use frontend URL for callback
        const redirectTo = `${env.API_URL}/auth/callback`;

        console.log('Starting Google OAuth with redirectTo:', redirectTo);

        const { data, error } = await supabase.auth.signInWithOAuth({
            provider: 'google',
            options: {
                redirectTo: redirectTo,
                queryParams: {
                    access_type: 'offline',
                    prompt: 'consent',
                }
            }
        });

        if (error) {
            console.error('Google OAuth error:', error);
            return res.status(401).json({ success: false, error: error.message });
        }

        console.log('Google OAuth URL generated:', data.url);
        return res.redirect(data.url);
    } catch (error) {
        console.error('Login error:', error);
        return res.status(500).json({
            success: false,
            message: 'An error occurred during login'
        });
    }
}

export async function loginWithX(req: Request, res: Response) {
    try {

        const supabase = createSupabaseClient({ req: req, res });
        const redirectTo = `${env.API_URL}/api/v1/auth/callback`;


        const { data, error } = await supabase.auth.signInWithOAuth({
            provider: 'twitter',
            options: {
                redirectTo: redirectTo,
            }
        })
        if (error) {
            return res.status(401).json({ success: false, error: error.message })
        }
        return res.redirect(data.url);
    } catch (error) {
        console.error('Login error:', error);
        return res.status(500).json({
            success: false,
            message: 'An error occurred during login'
        });
    }
}

export async function signOutHandler(req: Request, res: Response) {
    try {
        console.log('Starting sign out process...');
        const supabase = createSupabaseClient({ req, res });
        await supabase.auth.signOut();

        res.setHeader('Set-Cookie', [
            serialize('accessToken', '', {
                domain: cookieDomain,
                httpOnly: true,
                secure: true,
                path: '/',
                sameSite: 'none',
                maxAge: 0
            }),
            serialize('refreshToken', '', {
                domain: cookieDomain,
                httpOnly: true,
                secure: true,
                path: '/',
                sameSite: 'none',
                maxAge: 0
            }),
            serialize('userInfo', '', {
                domain: cookieDomain,
                httpOnly: true,
                secure: true,
                path: '/',
                sameSite: 'none',
                maxAge: 0
            })
        ]);

        console.log('Sign out successful');
        return res.status(200).json({ success: true, message: 'Signed out successfully' });
    } catch (error) {
        console.error('SignOut error:', error);
        return res.status(500).json({
            success: false,
            message: 'An error occurred during sign out'
        });
    }
}

export async function forgotPasswordHandler(req: Request, res: Response) {
    try {
        const { email } = req.body;
        if (!email || typeof email !== 'string') {
            return res.status(400).json({ success: false, error: 'Valid email is required' })
        }

        const supabase = createSupabaseClient({ req, res });

        const { data, error } = await supabase.auth.resetPasswordForEmail(email);
        if (error) {
            console.error('Forgot password error:', error);
            return res.status(400).json({ success: false, error: error.message })
        }
        return res.status(200).json({
            success: true,
            message: "Password reset email sent. Please check your inbox"
        });
    } catch (error) {
        console.error('Forgot password error:', error);
        return res.status(500).json({
            success: false,
            message: 'An error occurred during password reset'
        });
    }
}

export async function authCallbackHandler(req: Request, res: Response) {
    const { code, state } = req.query;
    console.log('Auth callback received with code:', code, 'state:', state);

    if (!code || typeof code !== 'string') {
        console.error('No code received in callback');
        return res.redirect(`${env.FRONTEND_URL}?auth=error&message=Missing+code`);
    }

    try {
        const supabase = createSupabaseClient({ req, res });
        console.log('Exchanging code for session...');

        const { data: { session, user }, error } = await supabase.auth.exchangeCodeForSession(code);
        if (error) {
            console.error('Code exchange error:', error);
            return res.redirect(`${env.FRONTEND_URL}?auth=error&message=${encodeURIComponent(error.message)}`);
        }

        if (!session || !user) {
            return res.redirect(`${env.FRONTEND_URL}?auth=error&message=Failed+to+create+session`);
        }

        // Check if this is a new user (first time sign in)
        const existingUser = await db
            .select({
                raw_user_meta_data: users.raw_user_meta_data
            })
            .from(users)
            .where(eq(users.id, user.id))
            .limit(1);

        // If user doesn't have a username, generate one
        const metadata = (existingUser?.[0]?.raw_user_meta_data || {}) as UserMetadata;
        if (!metadata.username) {
            const baseUsername = user.email?.split('@')[0].toLowerCase().replace(/[^a-z0-9]/g, '') || '';
            let username = baseUsername;
            let counter = 1;
            let isUnique = false;

            while (!isUnique) {
                const existingUsers = await db
                    .select({ id: users.id })
                    .from(users)
                    .where(sql`${users.raw_user_meta_data}->>'username' = ${username}`)
                    .limit(1);

                if (!existingUsers || existingUsers.length === 0) {
                    isUnique = true;
                } else {
                    username = `${baseUsername}${counter}`;
                    counter++;
                }
            }

            // Update user metadata with the generated username
            const { error: updateError } = await supabase.auth.updateUser({
                data: {
                    ...user.user_metadata,
                    username
                }
            });

            if (updateError) {
                console.error('Error updating user metadata:', updateError);
            }
        }

        if (session) {
            console.log('Session obtained successfully, setting cookies...');

            // Set cookies
            res.setHeader('Set-Cookie', [
                serialize('accessToken', session.access_token, {
                    domain: cookieDomain,
                    httpOnly: false,
                    secure: true,
                    path: '/',
                    sameSite: 'none',
                    maxAge: 60 * 60 * 24 * 7
                }),
                serialize('refreshToken', session.refresh_token, {
                    domain: cookieDomain,
                    httpOnly: false,
                    secure: true,
                    path: '/',
                    sameSite: 'none',
                    maxAge: 60 * 60 * 24 * 7
                }),
                serialize('userInfo', JSON.stringify(user), {
                    domain: cookieDomain,
                    httpOnly: false,
                    secure: true,
                    path: '/',
                    sameSite: 'none',
                    maxAge: 60 * 60 * 24 * 7
                })
            ]);

            console.log('Cookies set, redirecting to frontend...');

            return res.redirect(`${env.FRONTEND_URL}?auth=success`);
        }

        console.error('No session created');
        return res.redirect(`${env.FRONTEND_URL}?auth=error&message=No+session+created`);

    } catch (error) {
        console.error('Callback handler error:', error);
        return res.redirect(`${env.FRONTEND_URL}?auth=error&message=Server+error`);
    }
}

export async function getCurrentUser(req: AuthenticatedRequest, res: Response) {
    try {
        console.log('Getting current user...');

        const supabase = createSupabaseClient({ req, res });
        const token = req.cookies.accessToken || req.headers.authorization?.split(' ')[1];

        if (!token) {
            console.error('No token found in request');
            return res.status(401).json({ success: false, error: 'No authentication token found' });
        }

        console.log('Token found, getting user...');
        const { data, error } = await supabase.auth.getUser(token);

        if (error) {
            console.error('Error getting user:', error);
            return res.status(401).json({ success: false, error: error.message });
        }

        if (!data.user) {
            console.error('No user found in response');
            return res.status(401).json({ success: false, error: 'User not found' });
        }

        console.log('User found:', data.user.id);
        return res.status(200).json({
            success: true,
            message: 'Current user fetched successfully',
            user: data.user
        });
    } catch (error) {
        console.error('Unexpected error in getCurrentUser:', error);
        return res.status(500).json({
            success: false,
            error: 'An unexpected error occurred'
        });
    }
}

export async function updateProfileHandler(req: AuthenticatedRequest, res: Response) {
    try {
        let avatar_url = req.body.avatar_url || '';

        // Handle file upload with better memory management
        if (req.file) {
            const file = req.file;

            // Validate file size again (redundant but safe)
            if (file.size > 5 * 1024 * 1024) {
                return res.status(400).json({
                    success: false,
                    error: 'File size exceeds 5MB limit'
                });
            }

            const fileName = `avatars/${Date.now()}-${file.originalname}`;
            try {
                // Upload using buffer (more memory efficient than express-fileupload)
                avatar_url = await uploadToS3Stream(file.buffer, fileName, file.mimetype);

                // Clear the buffer from memory immediately after upload
                file.buffer = null as any;
            } catch (uploadError) {
                console.error('Avatar upload failed:', uploadError);
                return res.status(500).json({
                    success: false,
                    error: 'Failed to upload avatar'
                });
            }
        }

        // First validate username separately if it exists
        if (req.body.username) {
            const usernameValidation = usernameSchema.safeParse({ username: req.body.username });
            if (!usernameValidation.success) {
                const errors = usernameValidation.error.errors.map(err => ({
                    field: 'username',
                    message: err.message
                }));
                return res.status(400).json({
                    success: false,
                    details: errors
                });
            }
        }

        const parseResult = updateProfileSchema.safeParse(req.body);
        const supabase = createSupabaseClient({ req, res });

        if (!parseResult.success) {
            const errors = parseResult.error.errors.map(err => ({
                field: err.path.join('.'),
                message: err.message
            }));
            return res.status(400).json({
                success: false,
                error: 'Profile validation failed',
                details: errors
            });
        }

        const { name, email, username, bio, location, website, x, linkedin, github, farcaster, telegram, studentStatus, university, company, jobInterest, years, skills, hasExperience, experienceLevel } = parseResult.data;

        // Check for username uniqueness
        if (username) {
            const { data: existingUsers } = await supabase
                .from('users')
                .select('id')
                .eq('user_metadata->username', username)
                .neq('id', req.user.id);

            if (existingUsers && existingUsers.length > 0) {
                return res.status(400).json({
                    success: false,
                    error: 'Username validation failed',
                    details: [{
                        field: 'username',
                        message: 'This username is already taken'
                    }]
                });
            }
        }

        const accessToken = req.cookies.accessToken;
        const refreshToken = req.cookies.refreshToken;

        if (refreshToken) {
            await supabase.auth.setSession({
                access_token: accessToken,
                refresh_token: refreshToken,
            });
        } else {
            // If no refresh token, try to refresh the session
            const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
            if (sessionError || !sessionData.session) {
                return res.status(401).json({
                    success: false,
                    error: 'Session expired. Please login again.'
                });
            }
        }

        const { data, error } = await supabase.auth.updateUser({
            email: email,
            data: {
                name,
                username,
                bio,
                location,
                website,
                x,
                linkedin,
                github,
                farcaster,
                telegram,
                studentStatus,
                university,
                company,
                jobInterest,
                years,
                skills,
                hasExperience,
                experienceLevel,
                avatar_url
            }
        });

        if (error) {
            console.error('Profile update error:', error);
            return res.status(400).json({
                success: false,
                error: error.message
            });
        }

        return res.status(200).json({
            success: true,
            message: 'Profile updated successfully',
            user: data.user
        });

    } catch (error) {
        console.error('Profile update error:', error);
        return res.status(500).json({
            success: false,
            message: 'An error occurred while updating profile'
        });
    }
}

export async function getUserProfile(req: Request, res: Response) {
    try {
        const username = req.params.username;

        if (!username) {
            return res.status(400).json({
                success: false,
                error: 'Username is required'
            });
        }

        // Get user data from auth.users table using db instance
        const userData = await db
            .select({
                id: users.id,
                email: users.email,
                raw_user_meta_data: users.raw_user_meta_data,
                created_at: users.created_at
            })
            .from(users)
            .where(sql`${users.raw_user_meta_data}->>'username' = ${username}`)
            .limit(1);

        if (!userData || userData.length === 0) {
            return res.status(404).json({
                success: false,
                error: 'User profile not found'
            });
        }

        const user = userData[0];
        const metadata = (user.raw_user_meta_data || {}) as UserMetadata;

        // Format the response with only public data
        const profile = {
            id: user.id,
            username: metadata.username || null,
            name: metadata.name || null,
            bio: metadata.bio || null,
            location: metadata.location || null,
            website: metadata.website || null,
            x: metadata.x || null,
            linkedin: metadata.linkedin || null,
            github: metadata.github || null,
            farcaster: metadata.farcaster || null,
            telegram: metadata.telegram || null,
            studentStatus: metadata.studentStatus || null,
            university: metadata.university || null,
            company: metadata.company || null,
            jobInterest: metadata.jobInterest || null,
            years: metadata.years || null,
            skills: metadata.skills || [],
            hasExperience: metadata.hasExperience || null,
            experienceLevel: metadata.experienceLevel || null,
            avatar_url: metadata.avatar_url || null,
            createdAt: user.created_at
        };

        return res.status(200).json({
            success: true,
            data: profile
        });

    } catch (error) {
        console.error('Error in getUserProfile:', error);
        return res.status(500).json({
            success: false,
            error: 'An error occurred while fetching the profile'
        });
    }
}




