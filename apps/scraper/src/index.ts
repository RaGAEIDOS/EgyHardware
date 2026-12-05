import { logger } from './logger';
import { runAllSources, runSource } from './runner';

export async function runScheduledCrawls(): Promise<void> {
  logger.info({ event: 'scraper_scheduler_tick', sources: ['amazon-eg', 'btech', 'dubizzle-eg', 'egypt-laptop', 'facebook-marketplace', 'sigma-computer'] });
}

export { runSource, runAllSources };

if (process.env.SCRAPE_NOW === 'true') {
  void runAllSources();
}
