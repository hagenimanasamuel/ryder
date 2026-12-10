import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { env } from './config/env.js';
import healthRoutes from './routes/health.routes.js';
import authRoutes from './routes/auth.routes.js';
import locationsRoutes from './routes/locations.routes.js';
import driverRoutes from './routes/driver.routes.js';
import journeysRoutes from './routes/journeys.routes.js';
import bookingsRoutes from './routes/bookings.routes.js';
import messagesRoutes from './routes/messages.routes.js';
import eventsRoutes from './routes/events.routes.js';
import reportsRoutes from './routes/reports.routes.js';
import adminRoutes from './routes/admin.routes.js';
import walletRoutes from './routes/wallet.routes.js';
import { notFoundHandler } from './middleware/notFound.js';
import { errorHandler } from './middleware/errorHandler.js';

export function createApp() {
  const app = express();

  if (env.TRUST_PROXY) {
    app.set('trust proxy', 1);
  }

  app.use(helmet());
  app.use(
    cors({
      origin: env.CORS_ORIGIN.split(',').map((o) => o.trim()),
      credentials: true,
    })
  );
  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());

  app.use('/api', healthRoutes);
  app.use('/api', authRoutes);
  app.use('/api', locationsRoutes);
  app.use('/api', driverRoutes);
  app.use('/api', journeysRoutes);
  app.use('/api', bookingsRoutes);
  app.use('/api', messagesRoutes);
  app.use('/api', eventsRoutes);
  app.use('/api', reportsRoutes);
  app.use('/api', adminRoutes);
  app.use('/api', walletRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
