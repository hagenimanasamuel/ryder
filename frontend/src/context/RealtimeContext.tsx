import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { useAuth } from './AuthContext.tsx';
import { API_BASE_URL, getStoredAuthToken } from '../services/apiClient.ts';
import { messagesService } from '../services/messagesService.ts';

interface RealtimeContextValue {
  unreadMessages: number;
  liveConnected: boolean;
  lastEventTick: number;
  refreshCounts: () => Promise<void>;
}

const RealtimeContext = createContext<RealtimeContextValue>({
  unreadMessages: 0,
  liveConnected: false,
  lastEventTick: 0,
  refreshCounts: async () => {},
});

export function RealtimeProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [unreadMessages, setUnreadMessages] = useState(0);
  const [liveConnected, setLiveConnected] = useState(false);
  const [lastEventTick, setLastEventTick] = useState(0);

  const refreshCounts = useCallback(async () => {
    if (!user) {
      setUnreadMessages(0);
      return;
    }
    try {
      const count = await messagesService.getUnreadCount();
      setUnreadMessages(count);
    } catch {
      // Ignore transient network errors during background refresh
    }
  }, [user]);

  useEffect(() => {
    void refreshCounts();
  }, [refreshCounts]);

  useEffect(() => {
    if (!user || typeof EventSource === 'undefined') {
      setLiveConnected(false);
      return;
    }

    const token = getStoredAuthToken();
    const eventsUrl = token
      ? `${API_BASE_URL}/events?token=${encodeURIComponent(token)}`
      : `${API_BASE_URL}/events`;
    const source = new EventSource(eventsUrl, { withCredentials: true });

    const bump = () => {
      setLastEventTick((n) => n + 1);
      void refreshCounts();
    };

    source.addEventListener('connected', () => setLiveConnected(true));
    source.addEventListener('message:new', bump);
    source.addEventListener('booking:updated', bump);
    source.addEventListener('verification:updated', bump);
    source.addEventListener('wallet:updated', bump);
    source.addEventListener('ride-request:matched', bump);

    source.onerror = () => {
      setLiveConnected(false);
    };

    const pollTimer = setInterval(() => {
      void refreshCounts();
    }, 15000);

    return () => {
      clearInterval(pollTimer);
      source.close();
      setLiveConnected(false);
    };
  }, [user, refreshCounts]);

  return (
    <RealtimeContext.Provider
      value={{ unreadMessages, liveConnected, lastEventTick, refreshCounts }}
    >
      {children}
    </RealtimeContext.Provider>
  );
}

export function useRealtime() {
  return useContext(RealtimeContext);
}
