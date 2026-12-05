import { db, scrapeRuns, sources, type RawListing } from '@egy/shared';
import { eq } from 'drizzle-orm';
import type { Category } from '@egy/shared';
import { getConnector } from './connectors';
import { logger } from './logger';

export interface ScrapeOutcome {
  sourceId: string;
  status: 'success' | 'failed';
  listingsSeen: number;
  listingsNew: number;
  errors: string[];
}

export async function runSource(sourceId: string, category?: string): Promise<ScrapeOutcome> {
  const connector = getConnector(sourceId);
  if (!connector) {
    return { sourceId, status: 'failed', listingsSeen: 0, listingsNew: 0, errors: [`Unknown source: ${sourceId}`] };
  }

  const startedAt = new Date();
  const sourceRow = await db.select().from(sources).where(eq(sources.slug, sourceId)).limit(1);
  const sourceRowId = sourceRow[0]?.id ?? null;

  try {
    const listings: RawListing[] = [];
    if (connector.crawl) {
      for await (const listing of connector.crawl(category as Category)) {
        listings.push(listing);
      }
    } else {
      listings.push(...(await connector.search(category ?? 'GPU')));
    }
    const status = 'success';
    const finishedAt = new Date();
    logger.info({ event: 'scrape_run', sourceId, status, listingsSeen: listings.length });
    if (sourceRowId !== null) {
      await db.insert(scrapeRuns).values({
        sourceId: sourceRowId,
        status,
        startedAt,
        finishedAt,
        listingsSeen: listings.length,
        listingsNew: listings.length,
        errors: [],
      });
    }
    return { sourceId, status, listingsSeen: listings.length, listingsNew: listings.length, errors: [] };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    logger.error({ event: 'scrape_run_failed', sourceId, error: message });
    const finishedAt = new Date();
    if (sourceRowId !== null) {
      await db.insert(scrapeRuns).values({
        sourceId: sourceRowId,
        status: 'failed',
        startedAt,
        finishedAt,
        listingsSeen: 0,
        listingsNew: 0,
        errors: [message],
      });
    }
    return { sourceId, status: 'failed', listingsSeen: 0, listingsNew: 0, errors: [message] };
  }
}

export async function runAllSources(): Promise<void> {
  const { connectors } = await import('./connectors');
  for (const connector of connectors) {
    logger.info({ event: 'scraper_source_start', sourceId: connector.id });
    await runSource(connector.id);
  }
}
