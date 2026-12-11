import { bookingsService } from '../services/bookingsService.ts';

export type OfflineQueuedAction =
  | { id: string; type: 'CONFIRM_START'; bookingId: string; createdAt: string }
  | { id: string; type: 'PASSENGER_COMPLETE'; bookingId: string; createdAt: string }
  | {
      id: string;
      type: 'DRIVER_COMPLETE';
      bookingId: string;
      payload: {
        manualFallback?: boolean;
        lat?: number | null;
        lng?: number | null;
        accuracyM?: number | null;
      };
      createdAt: string;
    }
  | { id: string; type: 'DISPUTE'; bookingId: string; reason: string; createdAt: string };

const STORAGE_KEY = 'ryder_offline_action_queue_v1';

export function readOfflineQueue(): OfflineQueuedAction[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeOfflineQueue(items: OfflineQueuedAction[]) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage quota errors
  }
}

export function enqueueOfflineAction(
  action: Omit<OfflineQueuedAction, 'id' | 'createdAt'>
): OfflineQueuedAction[] {
  const current = readOfflineQueue();
  const next: OfflineQueuedAction[] = [
    ...current,
    {
      ...action,
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      createdAt: new Date().toISOString(),
    } as OfflineQueuedAction,
  ];
  writeOfflineQueue(next);
  return next;
}

export function isLikelyNetworkOfflineError(err: unknown): boolean {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return true;
  }
  if (err instanceof TypeError) {
    return true;
  }
  return false;
}

export async function flushOfflineQueue(): Promise<{ synced: number; remaining: OfflineQueuedAction[] }> {
  const queue = readOfflineQueue();
  if (queue.length === 0) {
    return { synced: 0, remaining: [] };
  }

  const remaining: OfflineQueuedAction[] = [];
  let synced = 0;

  for (let i = 0; i < queue.length; i += 1) {
    const item = queue[i];
    try {
      if (item.type === 'CONFIRM_START') {
        await bookingsService.confirmStart(item.bookingId);
      } else if (item.type === 'PASSENGER_COMPLETE') {
        await bookingsService.passengerComplete(item.bookingId);
      } else if (item.type === 'DRIVER_COMPLETE') {
        await bookingsService.driverComplete(item.bookingId, item.payload);
      } else if (item.type === 'DISPUTE') {
        await bookingsService.dispute(item.bookingId, item.reason);
      }
      synced += 1;
    } catch (err) {
      if (isLikelyNetworkOfflineError(err)) {
        remaining.push(...queue.slice(i));
        break;
      }
      // Server rejected with a business error (e.g. already completed), drop from queue safely
    }
  }

  writeOfflineQueue(remaining);
  return { synced, remaining };
}
