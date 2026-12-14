import { prisma } from '../../config/database.js';

export const locationsRepository = {
  async listAll() {
    const rows = await prisma.location.findMany({
      orderBy: [{ isDefaultReference: 'desc' }, { district: 'asc' }, { name: 'asc' }],
    });

    return rows.map((row) => ({
      ...row,
      latitude: Number(row.latitude),
      longitude: Number(row.longitude),
    }));
  },

  findById(id: string) {
    return prisma.location.findUnique({ where: { id } });
  },
};
