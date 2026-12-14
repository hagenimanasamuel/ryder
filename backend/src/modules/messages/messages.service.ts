import type { Locale } from '@prisma/client';
import { prisma } from '../../config/database.js';
import { messageRepository } from './messages.repository.js';
import { journeyRepository } from '../journeys/journeys.repository.js';
import { AppError } from '../../utils/appError.js';
import { eventsHub } from '../events/events.hub.js';
import { detectLocaleFromText, translateMessageText } from './translation.service.js';

export const messageService = {
  async listThreads(userId: string) {
    return messageRepository.listThreadsForUser(userId);
  },

  async countUnread(userId: string) {
    const unreadCount = await messageRepository.countUnread(userId);
    return { unreadCount };
  },

  async getThread(journeyId: string, requesterId: string, peerUserId?: string) {
    const journey = await journeyRepository.findById(journeyId);
    if (!journey) {
      throw new AppError(404, 'JOURNEY_NOT_FOUND', 'Journey not found');
    }

    const driverUserId = journey.driverProfile.userId;
    const targetPeerId = peerUserId || (requesterId !== driverUserId ? driverUserId : undefined);
    if (!targetPeerId) {
      throw new AppError(400, 'PEER_REQUIRED', 'peerUserId is required when driver views a thread');
    }
    if (targetPeerId === requesterId) {
      throw new AppError(400, 'INVALID_PEER', 'Cannot open a message thread with yourself');
    }

    return messageRepository.listThread(journeyId, requesterId, targetPeerId);
  },

  async sendMessage(input: {
    journeyId: string;
    bookingId?: string | null;
    senderId: string;
    recipientId?: string;
    body: string;
    sourceLocale?: Locale;
  }) {
    const journey = await journeyRepository.findById(input.journeyId);
    if (!journey) {
      throw new AppError(404, 'JOURNEY_NOT_FOUND', 'Journey not found');
    }

    const recipientId = input.recipientId || journey.driverProfile.userId;
    if (recipientId === input.senderId) {
      throw new AppError(400, 'CANNOT_MESSAGE_SELF', 'You cannot message yourself');
    }

    // A passenger can only write to the driver after booking a seat on this ride.
    const senderIsDriver = input.senderId === journey.driverProfile.userId;
    if (!senderIsDriver) {
      const booking = await prisma.booking.findFirst({
        where: {
          journeyId: journey.id,
          passengerId: input.senderId,
          status: { notIn: ['REJECTED', 'CANCELLED', 'REFUNDED'] },
        },
        select: { id: true },
      });
      if (!booking) {
        throw new AppError(
          403,
          'BOOKING_REQUIRED',
          'Book this ride before you message the driver'
        );
      }
    }

    const sender = await prisma.user.findUnique({
      where: { id: input.senderId },
      select: { preferredLocale: true },
    });

    const detected = detectLocaleFromText(
      input.body,
      input.sourceLocale ?? sender?.preferredLocale ?? 'en'
    );

    const created = await messageRepository.create({
      journeyId: input.journeyId,
      bookingId: input.bookingId ?? null,
      senderId: input.senderId,
      recipientId,
      body: input.body,
      sourceLocale: detected,
    });

    eventsHub.emitToUser(recipientId, 'message:new', { message: created });
    eventsHub.emitToUser(input.senderId, 'message:new', { message: created });

    return created;
  },

  async understandMessage(messageId: string, requesterId: string, requesterRole: string, targetLocale: Locale) {
    const message = await messageRepository.findById(messageId);
    if (!message) {
      throw new AppError(404, 'MESSAGE_NOT_FOUND', 'Message not found');
    }

    const isParticipant =
      message.senderId === requesterId ||
      message.recipientId === requesterId ||
      requesterRole === 'ADMIN';
    if (!isParticipant) {
      throw new AppError(403, 'FORBIDDEN', 'You do not have access to this message');
    }

    const result = await translateMessageText(message.body, message.sourceLocale, targetLocale);

    return {
      messageId: message.id,
      originalText: message.body,
      sourceLocale: result.detectedSourceLocale,
      targetLocale,
      translatedText: result.translatedText,
      provider: result.provider,
    };
  },
};
