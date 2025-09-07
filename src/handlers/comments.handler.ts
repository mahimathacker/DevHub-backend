import { Request, Response } from "express";
import { commentInputSchema, commentsSchema } from "../models/comments.model";
import { CommentsLikesTable } from "../database/migrations/015-create-comments-likes-table";
import { db } from "../database";
import { schema } from "../database/schema";
import { eq, and, sql } from "drizzle-orm";
import { users } from "../database/migrations/001-create-hackathons-blockchain-table";

export async function createComment(req: Request, res: Response) {
    try {
        const parseResult = commentInputSchema.safeParse(req.body);
        if (!parseResult.success) {
            return res.status(400).json({
                success: false,
                error: parseResult.error.format()
            });
        }

        const { module_type_id, record_id, content, parent_id } = parseResult.data;
        const user_id = req.user?.id;
        console.log('Request body:', parseResult.data);
        console.log('User ID:', user_id);
        if (!user_id) {
            return res.status(401).json({
                success: false,
                error: "Unauthorized"
            });
        }
        const moduleType = await db.select().from(schema.modulesTypes).where(eq(schema.modulesTypes.id, module_type_id));
        if (!moduleType) {
            return res.status(400).json({
                success: false,
                error: "Invalid module type"
            })
        }
        const record = await db.select().from(schema.comments).where(eq(schema.comments.record_id, record_id));
        if (!record) {
            return res.status(400).json({
                success: false,
                error: "Invalid record"
            })
        }
        const [newComments] = await db.insert(schema.comments).values({
            user_id,
            module_type_id,
            record_id,
            content,
            parent_id: parent_id || null
        }).returning();

        return res.status(201).json({
            success: true,
            comment: newComments
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            error: "Internal server error"
        });
    }
}

export async function getComments(req: Request, res: Response) {
    try {
        const { module_type_id, record_id } = req.query;
        if (!module_type_id || !record_id) {
            return res.status(200).json({
                data: []
            });
        }

        if (isNaN(Number(module_type_id)) || isNaN(Number(record_id))) {
            return res.status(400).json({
                success: false,
                error: "Invalid module_type_id or record_id"
            });
        }

        const user_id = req.user?.id;
        console.log('User ID:', user_id);
        const comments = await db
            .select({
                id: schema.comments.id,
                user_id: schema.comments.user_id,
                module_type_id: schema.comments.module_type_id,
                record_id: schema.comments.record_id,
                parent_id: schema.comments.parent_id,
                content: schema.comments.content,
                created_at: schema.comments.created_at,
                updated_at: schema.comments.updated_at,
                is_deleted: schema.comments.is_deleted,
                user_name: sql`(${users.raw_user_meta_data} ->> 'name')`.as('user_name'),
                username: sql`(${users.raw_user_meta_data} ->> 'username')`.as('username'),
                user_avatar: sql`(${users.raw_user_meta_data} ->> 'avatar_url')`.as('user_avatar'),
                likes_count: sql`(
                  SELECT COUNT(*) FROM ${CommentsLikesTable} 
                  WHERE ${CommentsLikesTable.comment_id} = ${schema.comments.id}
                )`.as('likes_count'),
                liked_by_user: user_id
                    ? sql`EXISTS(
                      SELECT 1 FROM ${CommentsLikesTable}
                      WHERE ${CommentsLikesTable}.comment_id = ${schema.comments.id}
                      AND ${CommentsLikesTable}.user_id = ${user_id}
                  )`.as('liked_by_user')
                    : sql`false`.as('liked_by_user')
            })
            .from(schema.comments)
            .leftJoin(users, eq(schema.comments.user_id, users.id))
            .where(
                and(
                    eq(schema.comments.module_type_id, Number(module_type_id)),
                    eq(schema.comments.record_id, Number(record_id))
                )
            );

        return res.status(200).json({
            success: true,
            data: comments || []
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            error: "Internal server error"
        });
    }
}


// Like a comment
export async function likeComment(req: Request, res: Response) {
    try {
        const user_id = req.user?.id;
        const { comment_id } = req.body;

        if (!user_id) {
            return res.status(401).json({ success: false, error: "Unauthorized" });
        }
        if (!comment_id || isNaN(Number(comment_id))) {
            return res.status(400).json({ success: false, error: "Invalid comment_id" });
        }

        // Prevent duplicate likes
        const existing = await db.select().from(CommentsLikesTable)
            .where(and(
                eq(CommentsLikesTable.user_id, user_id),
                eq(CommentsLikesTable.comment_id, Number(comment_id))
            ));
        if (existing.length > 0) {
            return res.status(409).json({ success: false, error: "Already liked" });
        }

        const [like] = await db.insert(CommentsLikesTable).values({
            user_id,
            comment_id: Number(comment_id)
        }).returning();

        return res.status(201).json({ success: true, like });
    } catch (error) {
        return res.status(500).json({ success: false, error: "Internal server error" });
    }
}

// Unlike a comment
export async function unlikeComment(req: Request, res: Response) {
    try {
        const user_id = req.user?.id;
        const { comment_id } = req.body;

        if (!user_id) {
            return res.status(401).json({ success: false, error: "Unauthorized" });
        }
        if (!comment_id || isNaN(Number(comment_id))) {
            return res.status(400).json({ success: false, error: "Invalid comment_id" });
        }

        await db.delete(CommentsLikesTable)
            .where(and(
                eq(CommentsLikesTable.user_id, user_id),
                eq(CommentsLikesTable.comment_id, Number(comment_id))
            ));

        return res.status(200).json({ success: true, message: "Unliked" });
    } catch (error) {
        return res.status(500).json({ success: false, error: "Internal server error" });
    }
}

export async function deleteComment(req: Request, res: Response) {
    try {
        const user_id = req.user?.id;
        const { comment_id } = req.params;

        if (!user_id) {
            return res.status(401).json({ success: false, error: "Unauthorized" });
        }
        if (!comment_id || isNaN(Number(comment_id))) {
            return res.status(400).json({ success: false, error: "Invalid comment_id" });
        }

        // Only allow the user who created the comment to delete it
        const comment = await db.select().from(schema.comments)
            .where(and(eq(schema.comments.id, Number(comment_id)), eq(schema.comments.user_id, user_id)));

        if (!comment.length) {
            return res.status(403).json({ success: false, error: "You can only delete your own comment" });
        }

        await db.update(schema.comments)
            .set({ content: '[deleted]', is_deleted: true, updated_at: new Date() })
            .where(eq(schema.comments.id, Number(comment_id)));

        return res.status(200).json({ success: true, message: "Comment deleted" });
    } catch (error) {
        console.error('Error deleting comment:', error);
        return res.status(500).json({ success: false, error: "Internal server error" });
    }
}

export async function editComment(req: Request, res: Response) {
    try {
        const user_id = req.user?.id;
        const { comment_id } = req.params;
        const { content } = req.body;

        if (!user_id) {
            return res.status(401).json({ success: false, error: "Unauthorized" });
        }
        if (!comment_id || isNaN(Number(comment_id)) || !content || typeof content !== 'string' || !content.trim()) {
            return res.status(400).json({ success: false, error: "Invalid comment_id or content" });
        }

        // Only allow the user who created the comment to edit it
        const comment = await db.select().from(schema.comments)
            .where(and(eq(schema.comments.id, Number(comment_id)), eq(schema.comments.user_id, user_id)));

        if (!comment.length) {
            return res.status(403).json({ success: false, error: "You can only edit your own comment" });
        }

        const [updatedComment] = await db.update(schema.comments)
            .set({ content, updated_at: new Date() })
            .where(eq(schema.comments.id, Number(comment_id)))
            .returning();

        return res.status(200).json({ success: true, comment: updatedComment });
    } catch (error) {
        return res.status(500).json({ success: false, error: "Internal server error" });
    }
}