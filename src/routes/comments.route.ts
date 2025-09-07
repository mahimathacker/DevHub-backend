import { Router } from "express";
import { createComment, getComments, likeComment, unlikeComment, deleteComment, editComment } from "../handlers/comments.handler";
import { verifySupabaseToken } from "../middlewares/auth.middleware";

const commentsRouter = Router();

commentsRouter.post('/', verifySupabaseToken, (req, res, next) => {
    createComment(req, res).catch(next);
})
commentsRouter.get('/', (req, res, next) => {
    getComments(req, res).catch(next);
})
commentsRouter.post('/like', verifySupabaseToken, (req, res, next) => {
    likeComment(req, res).catch(next);
})
commentsRouter.post('/unlike', verifySupabaseToken, (req, res, next) => {
    unlikeComment(req, res).catch(next);
})
commentsRouter.delete('/:comment_id', verifySupabaseToken, (req, res, next) => {
    deleteComment(req, res).catch(next);
})
commentsRouter.put('/:comment_id', verifySupabaseToken, (req, res, next) => {
    editComment(req, res).catch(next);
})
export default commentsRouter;
