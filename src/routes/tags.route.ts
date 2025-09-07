import { Router } from 'express';
import { 
  createTag, 
  getTags, 
  getTagBySlug, 
  updateTag, 
  deleteTag,
  getPopularTags,
  getQuestionsByTag,
  getTagStats,
  cleanupInvalidTags
} from '../handlers/tags.handler';
import { verifySupabaseToken } from '../middlewares/auth.middleware';

const router = Router();

// Public routes
router.get('/', (req, res, next) => {
  getTags(req, res).catch(next);
});
router.get('/popular', (req, res, next) => {
  getPopularTags(req, res).catch(next);
});
router.get('/stats', (req, res, next) => {
  getTagStats(req, res).catch(next);
});
router.get('/cleanup', (req, res, next) => {
  cleanupInvalidTags(req, res).catch(next);
});
router.get('/:slug', (req, res, next) => {
  getTagBySlug(req, res).catch(next);
});
router.get('/:slug/questions', (req, res, next) => {
  getQuestionsByTag(req, res).catch(next);
});

// Protected routes (require authentication)
router.post('/', verifySupabaseToken, (req, res, next) => {
  createTag(req, res).catch(next);
});
router.put('/:id', verifySupabaseToken, (req, res, next) => {
  updateTag(req, res).catch(next);
});
router.delete('/:id', verifySupabaseToken, (req, res, next) => {
  deleteTag(req, res).catch(next);
});

export default router; 