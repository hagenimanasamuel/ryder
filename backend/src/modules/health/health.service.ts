import { prisma } from '../../config/database.js';
import { AppError } from '../../utils/appError.js';

export const healthService = {
  getStatus() {
    return {
      service: 'ryder-api',
      status: 'ok',
      timestamp: new Date().toISOString(),
    };
  },

  async getReadiness() {
    try {
      await prisma.$queryRaw`SELECT 1`;
    } catch {
      throw new AppError(503, 'DATABASE_UNAVAILABLE', 'Database is not reachable');
    }

    return {
      service: 'ryder-api',
      database: 'connected',
      timestamp: new Date().toISOString(),
    };
  },
};
