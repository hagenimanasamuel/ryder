import { Router } from 'express';
import { sendSuccess } from '../utils/apiResponse.js';

const router = Router();

router.get('/health', (_req, res) => {
  sendSuccess(res, {
    service: 'ryder-api',
    status: 'ok',
    timestamp: new Date().toISOString(),
  });
});

export default router;
