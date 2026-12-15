import type { Request, Response } from 'express';
import { errorResponse } from '../utils/apiResponse.js';

export function notFoundHandler(_req: Request, res: Response): void {
  // routing-controllers calls next() after it sends a result, so an already
  // answered request can reach this handler. Leave it alone.
  if (res.headersSent) return;
  res.status(404).json(errorResponse('Resource not found', 'NOT_FOUND'));
}
