import { Router } from 'express';
import { adminController } from '../controllers/admin.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { writeRateLimiter } from '../middleware/rateLimiters.js';

const router = Router();

router.use('/admin', requireAuth, requireRole('ADMIN'));

router.get('/admin/overview', adminController.overview);
router.get('/admin/users', adminController.listUsers);
router.patch('/admin/users/:id/status', writeRateLimiter, adminController.updateUserStatus);
router.get('/admin/verifications', adminController.listVerifications);
router.post(
  '/admin/verifications/:driverProfileId/review',
  writeRateLimiter,
  adminController.reviewVerification
);
router.get('/admin/vehicles', adminController.listVehicles);
router.get('/admin/journeys', adminController.listJourneys);
router.post('/admin/journeys/:id/cancel', writeRateLimiter, adminController.cancelJourney);
router.get('/admin/bookings', adminController.listBookings);
router.get('/admin/reports', adminController.listReports);
router.patch('/admin/reports/:id', writeRateLimiter, adminController.resolveReport);

export default router;
