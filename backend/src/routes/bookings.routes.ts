import { Router } from 'express';
import { bookingController } from '../controllers/booking.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { writeRateLimiter } from '../middleware/rateLimiters.js';

const router = Router();

router.get('/bookings/me', requireAuth, bookingController.listMine);
router.get(
  '/driver/bookings',
  requireAuth,
  requireRole('DRIVER', 'ADMIN'),
  bookingController.listDriverRequests
);
router.get('/bookings/:id', requireAuth, bookingController.getById);

router.post('/bookings', requireAuth, writeRateLimiter, bookingController.create);
router.post(
  '/bookings/:id/respond',
  requireAuth,
  requireRole('DRIVER', 'ADMIN'),
  writeRateLimiter,
  bookingController.respond
);
router.post('/bookings/:id/cancel', requireAuth, writeRateLimiter, bookingController.cancel);

export default router;
