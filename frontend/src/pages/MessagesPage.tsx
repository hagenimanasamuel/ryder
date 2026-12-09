import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { MessageThreadSummary } from '../types/api.ts';
import { useRealtime } from '../context/RealtimeContext.tsx';
import { messagesService } from '../services/messagesService.ts';
import { ApiError } from '../services/apiClient.ts';
import { MessageThreadPanel } from '../components/MessageThreadPanel.tsx';
import { Alert } from '../components/ui/Alert.tsx';
import { EmptyState } from '../components/ui/EmptyState.tsx';

export function MessagesPage() {
  const { t } = useTranslation(['bookings', 'common']);
  const { lastEventTick } = useRealtime();
  const [threads, setThreads] = useState<MessageThreadSummary[]>([]);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadThreads = useCallback(async () => {
    try {
      const list = await messagesService.listThreads();
      setThreads(list);
      if (list.length > 0) {
        setSelectedKey((prev) =>
          prev && list.some((th) => `${th.journeyId}:${th.peerUser.id}` === prev)
            ? prev
            : `${list[0].journeyId}:${list[0].peerUser.id}`
        );
      }
      setErrorMsg(null);
    } catch (err) {
      setErrorMsg(err instanceof ApiError ? err.message : t('common:errors.generic'));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    void loadThreads();
  }, [loadThreads, lastEventTick]);

  const activeThread =
    threads.find((th) => `${th.journeyId}:${th.peerUser.id}` === selectedKey) ?? null;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 flex flex-col gap-5">
      <div>
        <h1 className="text-xl font-semibold text-[var(--color-text)]">
          {t('bookings:messages.title')}
        </h1>
        <p className="text-sm text-[var(--color-muted)]">{t('bookings:messages.subtitle')}</p>
      </div>

      {errorMsg ? <Alert tone="danger">{errorMsg}</Alert> : null}

      {loading ? (
        <p className="text-sm text-[var(--color-muted)]">{t('common:actions.loading')}</p>
      ) : threads.length === 0 ? (
        <EmptyState
          title={t('bookings:messages.title')}
          description={t('bookings:messages.noThreads')}
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <aside className="lg:col-span-4 ryder-panel divide-y divide-[var(--color-border)] overflow-hidden">
            {threads.map((th) => {
              const key = `${th.journeyId}:${th.peerUser.id}`;
              const isSelected = key === selectedKey;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setSelectedKey(key)}
                  className={`w-full text-start p-3.5 transition-colors cursor-pointer ${
                    isSelected ? 'bg-[var(--color-surface)]' : 'hover:bg-[var(--color-surface)]/60'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-sm text-[var(--color-text)]">
                      {th.peerUser.fullName}
                    </span>
                    {th.unreadCount > 0 ? (
                      <span className="px-1.5 py-0.5 text-[11px] font-semibold rounded-full bg-[var(--color-brand)] text-white">
                        {th.unreadCount}
                      </span>
                    ) : null}
                  </div>
                  <div className="text-xs text-[var(--color-muted)] mt-0.5">
                    {th.journey.areaName || th.journey.originName} &rarr;{' '}
                    {th.journey.destinationName}
                  </div>
                  <div className="text-xs text-[var(--color-muted)] truncate mt-1">
                    {th.lastMessage.body}
                  </div>
                </button>
              );
            })}
          </aside>

          <section className="lg:col-span-8">
            {activeThread ? (
              <MessageThreadPanel
                journeyId={activeThread.journeyId}
                peerUserId={activeThread.peerUser.id}
                peerName={`${activeThread.peerUser.fullName} (${
                  activeThread.journey.areaName || activeThread.journey.originName
                } -> ${activeThread.journey.destinationName})`}
              />
            ) : (
              <p className="text-sm text-[var(--color-muted)]">
                {t('bookings:messages.selectThread')}
              </p>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
