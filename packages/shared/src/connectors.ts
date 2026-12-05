import type { Category, ConnectorCondition, RawListing, SourceStatus, SourceType } from './types';

export interface SearchOptions {
  city?: string;
  category?: Category;
  limit?: number;
}

/**
 * One source connector. Each Egyptian hardware source gets exactly one file
 * in /apps/scraper/src/connectors implementing this interface.
 */
export interface SourceConnector {
  id: string;
  name: string;
  type: SourceType;
  condition: ConnectorCondition;
  rateLimitMs: number;
  /** Operational status, e.g. 'limited' when a source is expected to be bot-blocked. */
  status?: SourceStatus;
  /** Live search. Must never throw for a single broken source in the runner. */
  search(query: string, opts?: SearchOptions): Promise<RawListing[]>;
  /** Scheduled crawl. Optional. */
  crawl?(category: Category): AsyncIterable<RawListing>;
  /** Fallback deep link for UI when live data is unavailable. */
  buildDeepLink?(query: string, city?: string): string;
}
