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

router.post(
  '/bookings/:id/request-start',
  requireAuth,
  requireRole('DRIVER', 'ADMIN'),
  writeRateLimiter,
  bookingController.requestStart
);
router.post(
  '/bookings/:id/confirm-start',
  requireAuth,
  writeRateLimiter,
  bookingController.confirmStart
);
router.post('/bookings/:id/location', requireAuth, bookingController.updateLocation);
router.post(
  '/bookings/:id/passenger-complete',
  requireAuth,
  writeRateLimiter,
  bookingController.passengerComplete
);
router.post(
  '/bookings/:id/driver-complete',
  requireAuth,
  requireRole('DRIVER', 'ADMIN'),
  writeRateLimiter,
  bookingController.driverComplete
);
router.post('/bookings/:id/dispute', requireAuth, writeRateLimiter, bookingController.dispute);

export default router;
