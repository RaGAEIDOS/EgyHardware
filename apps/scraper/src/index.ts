import { logger } from './logger';
import { connectors } from './connectors';

export async function runScheduledCrawls(): Promise<void> {
  logger.info({ event: 'scraper_scheduler_tick', sources: connectors.map((connector) => connector.id) });
}
