import { User } from '@supabase/supabase-js';
import { z } from 'zod';
import { Request } from 'express';

export const emailPasswordSignUpSchema = z.object({
    name: z.string().min(1),
    email: z.string().email(),
    password: z.string()
        .min(8, { message: 'Password must be at least 8 characters long' })
        .regex(/[a-z]/, { message: 'Password must contain at least one lowercase letter' })
        .regex(/[A-Z]/, { message: 'Password must contain at least one uppercase letter' })
        .regex(/[0-9]/, { message: 'Password must contain at least one number' })
        .regex(/[^A-Za-z0-9]/, { message: 'Password must contain at least one special character' })
});

export const emailPasswordSignInSchema = z.object({
    rememberMe: z.boolean().optional(),
    email: z.string().email(),
    password: z.string()
        .min(8, { message: 'Password must be at least 8 characters long' })
        .regex(/[a-z]/, { message: 'Password must contain at least one lowercase letter' })
        .regex(/[A-Z]/, { message: 'Password must contain at least one uppercase letter' })
        .regex(/[0-9]/, { message: 'Password must contain at least one number' })
        .regex(/[^A-Za-z0-9]/, { message: 'Password must contain at least one special character' })
});

export const usernameSchema = z.object({
    username: z.string()
        .min(3, { message: 'Username must be at least 3 characters long' })
        .max(30, { message: 'Username must be at most 30 characters long' })
        .regex(/^[a-zA-Z0-9_]+$/, { message: 'Username can only contain letters, numbers, and underscores' })
});

export const updateProfileSchema = z.object({
    name: z.string().min(1),
    email: z.string().email(),
    username: z.string()
        .min(3, { message: 'Username must be at least 3 characters long' })
        .max(30, { message: 'Username must be at most 30 characters long' })
        .regex(/^[a-zA-Z0-9_]+$/, { message: 'Username can only contain letters, numbers, and underscores' })
        .optional(),
    bio: z.string().optional(),
    location: z.string().optional(),
    website: z.string().url().optional().or(z.literal('')),
    x: z.string().optional().or(z.literal('')),
    linkedin: z.string().optional().or(z.literal('')),
    github: z.string().optional().or(z.literal('')),
    farcaster: z.string().optional().or(z.literal('')),
    telegram: z.string().optional().or(z.literal('')),
    studentStatus: z.string().optional().or(z.literal('')),
    university: z.string().optional().or(z.literal('')),
    company: z.string().optional().or(z.literal('')),
    jobInterest: z.string().optional().or(z.literal('')),
    years: z.string().optional().or(z.literal('')),
    skills: z.string().array().optional().or(z.literal('')),
    hasExperience: z.string().optional().or(z.literal('')),
    experienceLevel: z.string().optional().or(z.literal('')),
    avatar_url: z.string().url().optional().or(z.literal(''))
});

export interface AuthenticatedRequest extends Request {
    user: User;
}