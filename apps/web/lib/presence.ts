/**
 * Tiny in-process presence store for the "visitors online" badge.
 *
 * Only a random browser-generated id and the last heartbeat time are kept.
 * No IP addresses, user agents or any other visitor data are stored.
 *
 * The store lives in the server process. On a single instance this is an
 * accurate count of active sessions; on a multi-instance/serverless host each
 * instance keeps its own slice. A shared KV/DB could replace this store later.
 */

const ONLINE_TTL_MS = 100_000;
const PRUNE_EVERY_MS = 30_000;
const MAX_VISITORS = 2_000;

interface PresenceStore {
  visitors: Map<string, number>;
  lastPrune: number;
}

const globalPresence = globalThis as typeof globalThis & {
  __egyHardwarePresence?: PresenceStore;
};

const store: PresenceStore = (globalPresence.__egyHardwarePresence ??= {
  visitors: new Map(),
  lastPrune: 0,
});

function prune(now: number) {
  if (now - store.lastPrune < PRUNE_EVERY_MS) return;
  store.lastPrune = now;
  for (const [id, seenAt] of store.visitors) {
    if (now - seenAt > ONLINE_TTL_MS) store.visitors.delete(id);
  }
}

function evictOldest() {
  let oldestId: string | null = null;
  let oldestSeen = Number.POSITIVE_INFINITY;
  for (const [id, seenAt] of store.visitors) {
    if (seenAt < oldestSeen) {
      oldestSeen = seenAt;
      oldestId = id;
    }
  }
  if (oldestId) store.visitors.delete(oldestId);
}

export function heartbeatVisitor(visitorId: string): number {
  const now = Date.now();
  prune(now);

  if (!store.visitors.has(visitorId) && store.visitors.size >= MAX_VISITORS) {
    evictOldest();
  }

  store.visitors.set(visitorId, now);
  return store.visitors.size;
}

export function getOnlineVisitors(): number {
  prune(Date.now());
  return store.visitors.size;
}
