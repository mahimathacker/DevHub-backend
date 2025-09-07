import { Router } from 'express';
import { loginWithEmailPassword, loginWithGoogle, loginWithX, signOutHandler, getCurrentUser, signUpHandler, authCallbackHandler, updateProfileHandler, getUserProfile } from '../handlers/auth.handler';
import type { AuthenticatedRequest } from '../models/auth.model';
import { verifySupabaseToken } from '../middlewares/auth.middleware';
import { upload } from '../handlers/upload-image.handler';

const authRouter = Router();

authRouter.post('/signin', (req, res, next) => {
    loginWithEmailPassword(req, res).catch(next);
});

authRouter.post('/signup', (req, res, next) => {
    signUpHandler(req, res).catch(next);
});

authRouter.get('/google', (req, res, next) => {
    loginWithGoogle(req, res).catch(next);
});

authRouter.get('/x', (req, res, next) => {
    loginWithX(req, res).catch(next);
});

authRouter.post('/logout', verifySupabaseToken, (req, res, next) => {
    signOutHandler(req, res).catch(next);
});
authRouter.get('/current-user', verifySupabaseToken, (req, res, next) => {
    getCurrentUser(req as AuthenticatedRequest, res).catch(next);
});

authRouter.get('/callback', (req, res, next) => {
    authCallbackHandler(req, res).catch(next);
});

authRouter.post('/update-profile', upload.single('file'), verifySupabaseToken, (req, res, next) => {
    updateProfileHandler(req as AuthenticatedRequest, res).catch(next);
});

authRouter.get('/profile/:username', (req, res, next) => {
    getUserProfile(req, res).catch(next);
});

export default authRouter;