import type { NextFunction, Request, Response } from 'express';
import { errorResponse } from '../utils/apiResponse.js';

const DEFAULT_MS = 30_000;

function skipTimeout(req: Request): boolean {
  const path = (req.originalUrl ?? req.url ?? '').split('?')[0] ?? '';
  // SSE and signed webhooks must not be cut off by the generic timeout.
  return path === '/api/events' || path.includes('/webhooks/');
}

/** Answer 503 when a handler takes longer than 30 seconds. */
export function apiRequestTimeout(ms = DEFAULT_MS) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (skipTimeout(req)) {
      next();
      return;
    }
    const timer = setTimeout(() => {
      if (!res.headersSent) {
        res.status(503).json(errorResponse('Request timed out', 'REQUEST_TIMEOUT'));
      }
    }, ms);
    res.on('finish', () => clearTimeout(timer));
    res.on('close', () => clearTimeout(timer));
    next();
  };
}
