import type { NextFunction, Request, Response } from 'express';
import {
  ExpressErrorMiddlewareInterface,
  HttpError,
  Middleware,
} from 'routing-controllers';
import type { ValidationError } from 'class-validator';
import { env } from '../config/env.js';
import { logger } from '../config/logger.js';
import { AppError } from '../utils/appError.js';
import { errorResponse } from '../utils/apiResponse.js';

const HTTP_CODE_NAMES: Record<number, string> = {
  400: 'BAD_REQUEST',
  401: 'UNAUTHORIZED',
  403: 'FORBIDDEN',
  404: 'NOT_FOUND',
  409: 'CONFLICT',
  413: 'PAYLOAD_TOO_LARGE',
  422: 'UNPROCESSABLE_ENTITY',
  429: 'RATE_LIMIT_EXCEEDED',
  503: 'SERVICE_UNAVAILABLE',
};

function classValidatorDetails(errors: ValidationError[]): Record<string, string[]> {
  const details: Record<string, string[]> = {};
  const walk = (list: ValidationError[], prefix = '') => {
    for (const error of list) {
      const key = prefix ? `${prefix}.${error.property}` : error.property;
      const messages = Object.values(error.constraints ?? {});
      if (messages.length > 0) details[key] = messages;
      if (error.children?.length) walk(error.children, key);
    }
  };
  walk(errors);
  return details;
}

@Middleware({ type: 'after' })
export class ErrorHandler implements ExpressErrorMiddlewareInterface {
  error(err: unknown, req: Request, res: Response, _next: NextFunction): void {
    if (res.headersSent) return;

    if (err instanceof AppError) {
      logger.debug('request_failed', {
        method: req.method,
        path: req.path,
        status: err.statusCode,
        code: err.code,
        message: err.message,
      });
      res.status(err.statusCode).json(errorResponse(err.message, err.code, err.details));
      return;
    }

    // body-parser rejects: malformed JSON and oversized bodies are client errors.
    const parseError = err as { type?: string; status?: number };
    if (parseError.type === 'entity.parse.failed') {
      res.status(400).json(errorResponse('Send valid JSON', 'BAD_REQUEST'));
      return;
    }
    if (parseError.type === 'entity.too.large') {
      res.status(413).json(errorResponse('Request body is too large', 'PAYLOAD_TOO_LARGE'));
      return;
    }

    // class-validator failures raised by routing-controllers.
    const candidate = err as { httpCode?: number; errors?: ValidationError[]; message?: string };
    if (Array.isArray(candidate.errors) && candidate.errors.length > 0) {
      res.status(400).json(
        errorResponse('Invalid request data', 'VALIDATION_ERROR', classValidatorDetails(candidate.errors))
      );
      return;
    }

    if (err instanceof HttpError) {
      const status = err.httpCode ?? 500;
      const code = HTTP_CODE_NAMES[status] ?? (status >= 500 ? 'INTERNAL_SERVER_ERROR' : 'REQUEST_FAILED');
      const message = status >= 500 ? 'An unexpected error occurred' : err.message;
      res.status(status).json(errorResponse(message, code));
      return;
    }

    if (env.NODE_ENV !== 'test') {
      logger.error('Unhandled error', {
        message: err instanceof Error ? err.message : String(err),
        stack: err instanceof Error ? err.stack : undefined,
      });
    }

    res.status(500).json(errorResponse('An unexpected error occurred', 'INTERNAL_SERVER_ERROR'));
  }
}
