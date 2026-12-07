import { Router } from 'express';
import { prisma } from '../config/database.js';
import { requireAuth } from '../middleware/auth.js';
import { writeRateLimiter } from '../middleware/rateLimiters.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { createReportSchema } from '../validators/report.validator.js';

const router = Router();

router.post('/reports', requireAuth, writeRateLimiter, async (req, res, next) => {
  try {
    const input = createReportSchema.parse(req.body);
    const report = await prisma.userReport.create({
      data: {
        reporterId: req.user!.id,
        reportedUserId: input.reportedUserId ?? null,
        journeyId: input.journeyId ?? null,
        bookingId: input.bookingId ?? null,
        reason: input.reason,
        details: input.details,
      },
    });
    sendSuccess(res, { report }, 201);
  } catch (err) {
    next(err);
  }
});

router.get('/reports/me', requireAuth, async (req, res, next) => {
  try {
    const reports = await prisma.userReport.findMany({
      where: { reporterId: req.user!.id },
      orderBy: { createdAt: 'desc' },
    });
    sendSuccess(res, { reports });
  } catch (err) {
    next(err);
  }
});

export default router;
