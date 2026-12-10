import { Router } from 'express';
import { journeyController } from '../controllers/journey.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { writeRateLimiter } from '../middleware/rateLimiters.js';

const router = Router();

router.get('/journeys', journeyController.listPublic);
router.get('/driver/journeys', requireAuth, requireRole('DRIVER', 'ADMIN'), journeyController.listMine);
router.get('/journeys/:id', journeyController.getById);

router.post(
  '/journeys',
  requireAuth,
  requireRole('DRIVER', 'ADMIN'),
  writeRateLimiter,
  journeyController.create
);
router.patch(
  '/journeys/:id',
  requireAuth,
  requireRole('DRIVER', 'ADMIN'),
  writeRateLimiter,
  journeyController.update
);
router.patch(
  '/journeys/:id/location',
  requireAuth,
  requireRole('DRIVER', 'ADMIN'),
  writeRateLimiter,
  journeyController.updateLiveLocation
);
router.post(
  '/journeys/:id/cancel',
  requireAuth,
  requireRole('DRIVER', 'ADMIN'),
  writeRateLimiter,
  journeyController.cancel
);
router.patch(
  '/journeys/:id/status',
  requireAuth,
  requireRole('DRIVER', 'ADMIN'),
  writeRateLimiter,
  journeyController.updateStatus
);

export default router;
