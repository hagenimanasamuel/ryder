import type { Locale } from '@prisma/client';
import { prisma } from '../../config/database.js';

const messageInclude = {
  sender: {
    select: { id: true, fullName: true, preferredLocale: true, role: true },
  },
  recipient: {
    select: { id: true, fullName: true, preferredLocale: true, role: true },
  },
  journey: {
    select: { id: true, originName: true, destinationName: true, areaName: true },
  },
} as const;

export const messageRepository = {
  create(input: {
    journeyId: string;
    bookingId?: string | null;
    senderId: string;
    recipientId: string;
    body: string;
    sourceLocale: Locale;
  }) {
    return prisma.message.create({
      data: {
        journeyId: input.journeyId,
        bookingId: input.bookingId ?? null,
        senderId: input.senderId,
        recipientId: input.recipientId,
        body: input.body,
        sourceLocale: input.sourceLocale,
      },
      include: messageInclude,
    });
  },

  findById(id: string) {
    return prisma.message.findUnique({
      where: { id },
      include: messageInclude,
    });
  },

  async listThread(journeyId: string, userId: string, peerUserId: string) {
    await prisma.message.updateMany({
      where: {
        journeyId,
        senderId: peerUserId,
        recipientId: userId,
        readAt: null,
      },
      data: { readAt: new Date() },
    });

    return prisma.message.findMany({
      where: {
        journeyId,
        OR: [
          { senderId: userId, recipientId: peerUserId },
          { senderId: peerUserId, recipientId: userId },
        ],
      },
      include: messageInclude,
      orderBy: { createdAt: 'asc' },
    });
  },

  async listThreadsForUser(userId: string) {
    const messages = await prisma.message.findMany({
      where: {
        OR: [{ senderId: userId }, { recipientId: userId }],
      },
      include: messageInclude,
      orderBy: { createdAt: 'desc' },
      take: 250,
    });

    const threadsMap = new Map<
      string,
      {
        journeyId: string;
        journey: { id: string; originName: string; destinationName: string; areaName: string | null };
        peerUser: { id: string; fullName: string; preferredLocale: Locale; role: string };
        lastMessage: (typeof messages)[number];
        unreadCount: number;
      }
    >();

    for (const msg of messages) {
      const peer = msg.senderId === userId ? msg.recipient : msg.sender;
      const key = `${msg.journeyId}:${peer.id}`;
      const existing = threadsMap.get(key);
      const isUnread = msg.recipientId === userId && msg.readAt === null;

      if (!existing) {
        threadsMap.set(key, {
          journeyId: msg.journeyId,
          journey: msg.journey,
          peerUser: peer,
          lastMessage: msg,
          unreadCount: isUnread ? 1 : 0,
        });
      } else if (isUnread) {
        existing.unreadCount += 1;
      }
    }

    return Array.from(threadsMap.values());
  },

  countUnread(userId: string) {
    return prisma.message.count({
      where: {
        recipientId: userId,
        readAt: null,
      },
    });
  },
};
