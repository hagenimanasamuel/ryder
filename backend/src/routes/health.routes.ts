import { Router } from 'express';
import { prisma } from '../config/database.js';
import { sendSuccess } from '../utils/apiResponse.js';

const router = Router();

router.get('/health', (_req, res) => {
  sendSuccess(res, {
    service: 'ryder-api',
    status: 'ok',
    timestamp: new Date().toISOString(),
  });
});

router.get('/health/ready', async (_req, res, next) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    sendSuccess(res, {
      service: 'ryder-api',
      database: 'connected',
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    next(error);
  }
});

export default router;
