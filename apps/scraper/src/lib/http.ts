export const DEFAULT_USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';

export interface FetchHtmlOptions {
  timeoutMs?: number;
  maxRetries?: number;
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function fetchWithRetry(url: string, options: FetchHtmlOptions = {}): Promise<string> {
  const { timeoutMs = 15000, maxRetries = 3 } = options;
  let lastError: Error | null = null;
  for (let attempt = 1; attempt <= maxRetries; attempt += 1) {
    try {
      const response = await fetch(url, {
        headers: { 'User-Agent': DEFAULT_USER_AGENT, Accept: 'text/html,application/xhtml+xml' },
        redirect: 'follow',
        signal: AbortSignal.timeout(timeoutMs),
      });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status} for ${url}`);
      }
      const html = await response.text();
      if (!html || html.length < 100) {
        throw new Error(`Empty body for ${url}`);
      }
      return html;
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));
      if (attempt < maxRetries) {
        await sleep(Math.min(1000 * 2 ** attempt, 30000));
      }
    }
  }
  throw lastError ?? new Error(`Failed to fetch ${url}`);
}

export async function fetchHtml(url: string, options?: FetchHtmlOptions): Promise<string> {
  return fetchWithRetry(url, options);
}
