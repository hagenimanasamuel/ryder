import { Router } from 'express';
import { locationsRepository } from '../repositories/locations.repository.js';
import { sendSuccess } from '../utils/apiResponse.js';

const router = Router();

router.get('/locations', async (_req, res, next) => {
  try {
    const locations = await locationsRepository.listAll();
    sendSuccess(res, { locations });
  } catch (err) {
    next(err);
  }
});

export default router;
