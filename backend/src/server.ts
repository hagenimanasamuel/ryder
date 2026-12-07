import { createApp } from './app.js';
import { initializeDatabase, prisma } from './config/database.js';
import { env } from './config/env.js';

async function startServer() {
  await initializeDatabase();

  const app = createApp();
  const server = app.listen(env.PORT, () => {
    console.log(`Ryder API listening on port ${env.PORT} (${env.NODE_ENV})`);
  });

  const shutdown = async () => {
    server.close(async () => {
      await prisma.$disconnect();
      process.exit(0);
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

startServer().catch((err) => {
  console.error('Failed to start Ryder API:', err instanceof Error ? err.message : err);
  process.exit(1);
});
