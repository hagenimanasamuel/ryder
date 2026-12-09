import type { AppLocale } from '../i18n/index.ts';
import type {
  ChatMessage,
  MessageThreadSummary,
  MessageTranslation,
} from '../types/api.ts';
import { apiRequest } from './apiClient.ts';

export const messagesService = {
  async listThreads(): Promise<MessageThreadSummary[]> {
    const { data } = await apiRequest<{ threads: MessageThreadSummary[] }>('/messages/threads');
    return data.threads;
  },

  async getUnreadCount(): Promise<number> {
    const { data } = await apiRequest<{ unreadCount: number }>('/messages/unread-count');
    return data.unreadCount;
  },

  async getThread(journeyId: string, peerUserId?: string): Promise<ChatMessage[]> {
    const params = new URLSearchParams({ journeyId });
    if (peerUserId) params.set('peerUserId', peerUserId);
    const { data } = await apiRequest<{ messages: ChatMessage[] }>(
      `/messages/thread?${params.toString()}`
    );
    return data.messages;
  },

  async sendMessage(payload: {
    journeyId: string;
    bookingId?: string | null;
    recipientId?: string;
    body: string;
    sourceLocale?: AppLocale;
  }): Promise<ChatMessage> {
    const { data } = await apiRequest<{ message: ChatMessage }>('/messages', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return data.message;
  },

  async understandMessage(id: string, targetLocale: AppLocale): Promise<MessageTranslation> {
    const { data } = await apiRequest<{ translation: MessageTranslation }>(
      `/messages/${id}/understand`,
      {
        method: 'POST',
        body: JSON.stringify({ targetLocale }),
      }
    );
    return data.translation;
  },
};
