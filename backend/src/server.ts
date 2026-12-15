import { createApp } from './app.js';
import { initializeDatabase, prisma } from './config/database.js';
import { env } from './config/env.js';
import { logger } from './config/logger.js';
import { bookingService } from './modules/bookings/bookings.service.js';

async function startServer() {
  await initializeDatabase();

  const app = createApp();
  const server = app.listen(env.PORT, () => {
    logger.info(`Ryder API listening on port ${env.PORT} (${env.NODE_ENV})`);
  });

  // Driver-approval grace period sweeps run on the server, not the clients.
  const autoCompletionInterval = setInterval(() => {
    void bookingService.processAutoCompletions().catch((err) => {
      logger.error('Auto-completion sweep failed', err);
    });
    void bookingService.expireStalePendingPayments().catch((err) => {
      logger.error('Pending payment sweep failed', err);
    });
  }, 30_000);
  autoCompletionInterval.unref();

  const shutdown = async (signal: string) => {
    logger.info(`Received ${signal}, shutting down`);
    clearInterval(autoCompletionInterval);
    server.close(async () => {
      await prisma.$disconnect();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => void shutdown('SIGINT'));
  process.on('SIGTERM', () => void shutdown('SIGTERM'));
}

startServer().catch((err) => {
  logger.error('Failed to start Ryder API', err);
  process.exit(1);
});
