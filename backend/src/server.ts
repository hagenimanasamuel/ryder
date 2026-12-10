import { createApp } from './app.js';
import { initializeDatabase, prisma } from './config/database.js';
import { env } from './config/env.js';
import { bookingService } from './services/booking.service.js';

async function startServer() {
  await initializeDatabase();

  const app = createApp();
  const server = app.listen(env.PORT, () => {
    console.log(`Ryder API listening on port ${env.PORT} (${env.NODE_ENV})`);
  });

  // Server-side 15-minute grace period sweep runs independently of client connectivity
  const autoCompletionInterval = setInterval(() => {
    void bookingService.processAutoCompletions().catch((err) => {
      console.error('Auto-completion sweep error:', err);
    });
  }, 30_000);
  autoCompletionInterval.unref();

  const shutdown = async () => {
    clearInterval(autoCompletionInterval);
    server.close(async () => {
      await prisma.$disconnect();
      process.exit(0);
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

startServer().catch((err) => {
  console.error('Failed to start Ryder API:', err);
  process.exit(1);
});
