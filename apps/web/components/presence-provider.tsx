'use client';

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

const VISITOR_KEY = 'egyhardware-visitor-v1';
const HEARTBEAT_MS = 30_000;
const VISITOR_ID = /^[a-zA-Z0-9-]{8,64}$/;

const OnlineVisitorsContext = createContext<number | null>(null);

function newVisitorId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `v-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
}

function readVisitorId(): string {
  try {
    const stored = window.localStorage.getItem(VISITOR_KEY);
    if (stored && VISITOR_ID.test(stored)) return stored;
    const id = newVisitorId();
    window.localStorage.setItem(VISITOR_KEY, id);
    return id;
  } catch {
    return newVisitorId();
  }
}

/**
 * One anonymous heartbeat per browser, shared by every LiveVisitors pill on
 * the page. The only stored value is a random id kept in local storage.
 */
export function PresenceProvider({ children }: { children: ReactNode }) {
  const [online, setOnline] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    const visitorId = readVisitorId();

    async function ping() {
      try {
        const response = await fetch('/api/presence', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: visitorId }),
          cache: 'no-store',
          keepalive: true,
        });
        if (!response.ok) return;
        const data = (await response.json()) as { online?: unknown };
        if (active && typeof data.online === 'number') setOnline(data.online);
      } catch {
        // Keep the last known number when the network is unavailable.
      }
    }

    function onVisibilityChange() {
      if (document.visibilityState === 'visible') void ping();
    }

    void ping();
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') void ping();
    }, HEARTBEAT_MS);
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      active = false;
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, []);

  return <OnlineVisitorsContext.Provider value={online}>{children}</OnlineVisitorsContext.Provider>;
}

export function useOnlineVisitors() {
  return useContext(OnlineVisitorsContext);
}
