import { Router } from 'express';
import { driverController } from '../controllers/driver.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { writeRateLimiter } from '../middleware/rateLimiters.js';

const router = Router();

router.use('/driver', requireAuth, requireRole('DRIVER', 'ADMIN'));

router.get('/driver/profile', driverController.getProfile);
router.put('/driver/profile', writeRateLimiter, driverController.upsertProfile);
router.post('/driver/verification', writeRateLimiter, driverController.submitVerification);
router.get('/driver/vehicles', driverController.listVehicles);
router.post('/driver/vehicles', writeRateLimiter, driverController.addVehicle);
router.patch('/driver/vehicles/:id', writeRateLimiter, driverController.updateVehicle);

export default router;
