import { Router } from 'express';
import { walletController } from '../controllers/wallet.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { writeRateLimiter } from '../middleware/rateLimiters.js';

const router = Router();

router.use('/driver/wallet', requireAuth, requireRole('DRIVER', 'ADMIN'));

router.get('/driver/wallet', walletController.getWallet);
router.post('/driver/wallet/withdraw', writeRateLimiter, walletController.requestWithdrawal);

export default router;
