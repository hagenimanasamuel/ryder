import 'reflect-metadata';
import express from 'express';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import helmet from 'helmet';
import { useExpressServer } from 'routing-controllers';
import type { ValidatorOptions } from 'class-validator';
import { env } from './config/env.js';
import { controllers } from './modules/index.js';
import {
  createAuthorizationChecker,
  createCurrentUserChecker,
} from './middlewares/auth.middleware.js';
import { ErrorHandler } from './middlewares/error.handler.js';
import {
  httpRequestLoggerMiddleware,
  requestIdMiddleware,
} from './middlewares/logging.middleware.js';
import {
  authLoginRateLimit,
  authRegisterRateLimit,
  globalApiRateLimit,
  guestWriteRateLimit,
  passwordResetRateLimit,
  webhookRateLimit,
  writeRateLimit,
} from './middlewares/rate-limit.middleware.js';
import { apiRequestTimeout } from './middlewares/request-timeout.middleware.js';
import { notFoundHandler } from './middlewares/not-found.middleware.js';
import { ResponseInterceptor } from './interceptors/response.interceptor.js';

const validationOptions: ValidatorOptions = {
  whitelist: true,
  forbidNonWhitelisted: false,
};

export function createApp() {
  const app = express();

  app.disable('x-powered-by');
  if (env.TRUST_PROXY) {
    app.set('trust proxy', 1);
  }

  app.use(requestIdMiddleware);
  app.use(httpRequestLoggerMiddleware);

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
      contentSecurityPolicy: false,
      hsts: env.NODE_ENV === 'production' ? { maxAge: 31_536_000, includeSubDomains: true } : false,
      referrerPolicy: { policy: 'no-referrer' },
    })
  );

  app.use(
    cors({
      origin: env.CORS_ORIGIN.split(',')
        .map((origin) => origin.trim())
        .filter(Boolean),
      credentials: true,
      methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
    })
  );
  app.use(compression());

  // Vehicle forms carry up to 4 compressed photos, so this path gets more room.
  app.use('/api/driver/vehicles', express.json({ limit: '4mb' }));
  app.use(
    express.json({
      limit: '1mb',
      verify: (req, _res, buf) => {
        // Webhook signatures are checked against the exact bytes received.
        (req as unknown as { rawBody?: string }).rawBody = buf.toString('utf8');
      },
    })
  );
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));
  app.use((req, _res, next) => {
    (req as unknown as { _body?: boolean })._body = true;
    next();
  });
  app.use(cookieParser());

  // Per-route limits sit in front of the controllers; the blanket limit caps everything.
  app.use('/api/auth/login', authLoginRateLimit);
  app.use('/api/auth/register', authRegisterRateLimit);
  app.use('/api/auth/forgot-password', passwordResetRateLimit);
  app.use('/api/auth/reset-password', passwordResetRateLimit);
  app.use('/api/bookings/guest', guestWriteRateLimit);
  app.use('/api/webhooks/keyypress', webhookRateLimit);
  // Every non-GET API call shares one write budget, on top of the limits above.
  app.use('/api', (req, res, next) => {
    if (req.method === 'GET' || req.method === 'HEAD' || req.method === 'OPTIONS') {
      next();
      return;
    }
    void writeRateLimit(req, res, next);
  });
  app.use('/api', globalApiRateLimit);
  app.use('/api', apiRequestTimeout());

  useExpressServer(app, {
    routePrefix: '/api',
    controllers: Object.values(controllers),
    validation: validationOptions,
    classTransformer: true,
    authorizationChecker: createAuthorizationChecker(),
    currentUserChecker: createCurrentUserChecker(),
    defaultErrorHandler: false,
    middlewares: [ErrorHandler],
    interceptors: [ResponseInterceptor],
  });

  app.use(notFoundHandler);

  return app;
}
