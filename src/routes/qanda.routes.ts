import { Router } from 'express';
import { verifySupabaseToken } from '../middlewares/auth.middleware';
import { upload } from '../handlers/upload-image.handler';
import * as categoryHandlers from '../handlers/categories.handler';
import * as questionHandlers from '../handlers/questions.handler';
import * as answerHandlers from '../handlers/answer.handler';

const router = Router();

// Category routes
router.post('/categories', verifySupabaseToken, (req, res, next) => {
  categoryHandlers.createCategory(req, res).catch(next);
});
router.get('/categories', (req, res, next) => {
  categoryHandlers.getCategories(req, res).catch(next);
});
router.get('/categories/:id', (req, res, next) => {
  categoryHandlers.getCategory(req, res).catch(next);
});
router.put('/categories/:id', verifySupabaseToken, (req, res, next) => {
  categoryHandlers.updateCategory(req, res).catch(next);
});
router.delete('/categories/:id', verifySupabaseToken, (req, res, next) => {
  categoryHandlers.deleteCategory(req, res).catch(next);
});

// Question routes
router.post('/questions', verifySupabaseToken, upload.array('images', 5), (req, res, next) => {
  questionHandlers.createQuestion(req, res).catch(next);
});
router.get('/questions', (req, res, next) => {
  questionHandlers.getQuestions(req, res).catch(next);
});
router.get('/questions/slug/:slug', (req, res, next) => {
  questionHandlers.getQuestionBySlug(req, res).catch(next);
});
router.get('/questions/:id', (req, res, next) => {
  questionHandlers.getQuestion(req, res).catch(next);
});
router.put('/questions/:id', verifySupabaseToken, upload.array('images', 5), (req, res, next) => {
  questionHandlers.updateQuestion(req, res).catch(next);
});
router.delete('/questions/:id', verifySupabaseToken, (req, res, next) => {
  questionHandlers.deleteQuestion(req, res).catch(next);
});
router.post('/questions/:id/vote', verifySupabaseToken, (req, res, next) => {
  questionHandlers.voteQuestion(req, res).catch(next);
});
router.get('/questions/:id/vote', verifySupabaseToken, (req, res, next) => {
  questionHandlers.getUserVote(req, res).catch(next);
});

// Answer routes
router.post('/answers', verifySupabaseToken, upload.array('images', 5), (req, res, next) => {
  answerHandlers.createAnswer(req, res).catch(next);
});
router.get('/answers', (req, res, next) => {
  answerHandlers.getAnswers(req, res).catch(next);
});
router.get('/answers/:id', (req, res, next) => {
  answerHandlers.getAnswerById(req, res).catch(next);
});
router.put('/answers/:id', verifySupabaseToken, upload.array('images', 5), (req, res, next) => {
  answerHandlers.updateAnswer(req, res).catch(next);
});
router.delete('/answers/:id', verifySupabaseToken, (req, res, next) => {
  answerHandlers.deleteAnswer(req, res).catch(next);
});
router.post('/answers/:id/vote', verifySupabaseToken, (req, res, next) => {
  answerHandlers.voteAnswer(req, res).catch(next);
});
router.post('/answers/:id/accept', verifySupabaseToken, (req, res, next) => {
  answerHandlers.acceptAnswer(req, res).catch(next);
});
router.get('/questions/:id/answers', (req, res, next) => {
  answerHandlers.getAnswersByQuestionId(req, res).catch(next);
});
router.get('/answers/:id/vote', verifySupabaseToken, (req, res, next) => {
  answerHandlers.getUserAnswerVote(req, res).catch(next);
});

export default router; 