import type { SourceConnector } from '@egy/shared';

/**
 * Marker for future shared plumbing (rate limiter, backoff, cache, http client).
 * Each source connector lives in its own file under src/connectors/.
 */
export interface ConnectorContext {
  sourceId: string;
  rateLimitMs: number;
}

export type { SourceConnector };
