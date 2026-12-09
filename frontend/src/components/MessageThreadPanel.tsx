import { useCallback, useEffect, useState } from 'react';
import { Languages, Send } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { ChatMessage, MessageTranslation } from '../types/api.ts';
import type { AppLocale } from '../i18n/index.ts';
import { useAuth } from '../context/AuthContext.tsx';
import { useRealtime } from '../context/RealtimeContext.tsx';
import { messagesService } from '../services/messagesService.ts';
import { ApiError } from '../services/apiClient.ts';
import { formatKigaliDateTime } from '../utils/format.ts';
import { Alert } from './ui/Alert.tsx';
import { Button } from './ui/Button.tsx';

interface MessageThreadPanelProps {
  journeyId: string;
  bookingId?: string | null;
  peerUserId?: string;
  peerName?: string;
}

export function MessageThreadPanel({
  journeyId,
  bookingId,
  peerUserId,
  peerName,
}: MessageThreadPanelProps) {
  const { t, i18n } = useTranslation(['bookings', 'common']);
  const locale = (['en', 'rw', 'ar'].includes(i18n.language) ? i18n.language : 'en') as AppLocale;
  const { user } = useAuth();
  const { lastEventTick, liveConnected, refreshCounts } = useRealtime();

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [body, setBody] = useState('');
  const [sending, setSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [translations, setTranslations] = useState<Record<string, MessageTranslation>>({});
  const [translatingId, setTranslatingId] = useState<string | null>(null);

  const loadThread = useCallback(async () => {
    if (!user) return;
    try {
      const list = await messagesService.getThread(journeyId, peerUserId);
      setMessages(list);
      await refreshCounts();
    } catch (err) {
      setErrorMsg(err instanceof ApiError ? err.message : t('common:errors.generic'));
    }
  }, [journeyId, peerUserId, refreshCounts, t, user]);

  useEffect(() => {
    void loadThread();
  }, [loadThread, lastEventTick]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!body.trim()) return;
    setSending(true);
    setErrorMsg(null);
    try {
      const sent = await messagesService.sendMessage({
        journeyId,
        bookingId: bookingId ?? null,
        recipientId: peerUserId,
        body: body.trim(),
        sourceLocale: locale,
      });
      setMessages((prev) => [...prev, sent]);
      setBody('');
    } catch (err) {
      setErrorMsg(err instanceof ApiError ? err.message : t('common:errors.generic'));
    } finally {
      setSending(false);
    }
  };

  const handleUnderstand = async (messageId: string) => {
    setTranslatingId(messageId);
    setErrorMsg(null);
    try {
      const result = await messagesService.understandMessage(messageId, locale);
      setTranslations((prev) => ({ ...prev, [messageId]: result }));
    } catch (err) {
      setErrorMsg(err instanceof ApiError ? err.message : t('common:errors.generic'));
    } finally {
      setTranslatingId(null);
    }
  };

  return (
    <div className="ryder-panel flex flex-col overflow-hidden">
      <div className="px-4 py-3 border-b border-[var(--color-border)] bg-[var(--color-surface)] flex items-center justify-between gap-2">
        <div className="font-semibold text-sm text-[var(--color-text)]">
          {peerName || t('bookings:messages.title')}
        </div>
        {liveConnected ? (
          <span className="inline-flex items-center gap-1.5 text-[11px] text-[var(--color-success)]">
            <span className="w-2 h-2 rounded-full bg-[var(--color-success)]" />
            <span>{t('bookings:messages.liveConnected')}</span>
          </span>
        ) : null}
      </div>

      {errorMsg ? (
        <div className="p-3">
          <Alert tone="danger">{errorMsg}</Alert>
        </div>
      ) : null}

      <div className="p-4 flex flex-col gap-3 max-h-[360px] overflow-y-auto bg-[var(--color-background)]">
        {messages.length === 0 ? (
          <p className="text-xs text-[var(--color-muted)]">{t('bookings:messages.placeholder')}</p>
        ) : (
          messages.map((msg) => {
            const isMine = msg.senderId === user?.id;
            const translated = translations[msg.id];
            return (
              <div
                key={msg.id}
                className={`ryder-animate-in flex flex-col max-w-[85%] ${
                  isMine ? 'self-end items-end' : 'self-start items-start'
                }`}
              >
                <div
                  className={`rounded-[var(--radius-lg)] px-3.5 py-2.5 text-sm border ${
                    isMine
                      ? 'bg-[var(--color-brand)] text-white border-[var(--color-brand)]'
                      : 'bg-[var(--color-surface)] text-[var(--color-text)] border-[var(--color-border)]'
                  }`}
                >
                  <div className="text-[11px] opacity-75 mb-1">
                    {msg.sender.fullName} | {formatKigaliDateTime(msg.createdAt, locale)}
                  </div>
                  <p className="whitespace-pre-wrap break-words">{msg.body}</p>

                  {translated ? (
                    <div
                      className={`mt-2 pt-2 border-t text-xs ${
                        isMine ? 'border-white/25 text-white/95' : 'border-[var(--color-border)] text-[var(--color-text)]'
                      }`}
                    >
                      <span className="font-semibold">
                        {t('bookings:messages.translatedLabel')}:
                      </span>{' '}
                      {translated.translatedText}
                    </div>
                  ) : null}
                </div>

                {!isMine ? (
                  <button
                    type="button"
                    onClick={() => handleUnderstand(msg.id)}
                    disabled={translatingId === msg.id}
                    className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium text-[var(--color-brand)] hover:underline cursor-pointer"
                  >
                    <Languages className="w-3 h-3" aria-hidden="true" />
                    <span>
                      {translatingId === msg.id
                        ? t('bookings:messages.translating')
                        : t('bookings:messages.understand')}
                    </span>
                  </button>
                ) : null}
              </div>
            );
          })
        )}
      </div>

      <form
        onSubmit={handleSend}
        className="p-3 border-t border-[var(--color-border)] bg-[var(--color-surface)] flex items-center gap-2"
      >
        <input
          type="text"
          className="ryder-input flex-1"
          placeholder={t('bookings:messages.placeholder')}
          value={body}
          onChange={(e) => setBody(e.target.value)}
        />
        <Button type="submit" disabled={sending || !body.trim()}>
          <Send className="w-4 h-4" aria-hidden="true" />
          <span>{t('bookings:messages.send')}</span>
        </Button>
      </form>
    </div>
  );
}
