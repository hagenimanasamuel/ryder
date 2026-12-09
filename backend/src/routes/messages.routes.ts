import { Router } from 'express';
import { messageController } from '../controllers/message.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { writeRateLimiter } from '../middleware/rateLimiters.js';

const router = Router();

router.use('/messages', requireAuth);

router.get('/messages/threads', messageController.listThreads);
router.get('/messages/unread-count', messageController.unreadCount);
router.get('/messages/thread', messageController.getThread);
router.post('/messages', writeRateLimiter, messageController.send);
router.post('/messages/:id/understand', writeRateLimiter, messageController.understand);

export default router;
