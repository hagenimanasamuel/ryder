import { Router } from 'express';
import { authController } from '../controllers/auth.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { authRateLimiter, writeRateLimiter } from '../middleware/rateLimiters.js';

const router = Router();

router.post('/auth/register', authRateLimiter, authController.register);
router.post('/auth/login', authRateLimiter, authController.login);
router.post('/auth/logout', authController.logout);
router.get('/auth/me', requireAuth, authController.me);
router.patch('/profile', requireAuth, writeRateLimiter, authController.updateProfile);

export default router;
