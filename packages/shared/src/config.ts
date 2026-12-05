import { z } from 'zod';

export const envSchema = z.object({
  DATABASE_URL: z.string().min(10),
  SCRAPER_API_KEY: z.string().min(1),
  NEXT_PUBLIC_APP_URL: z.string().url().default('http://localhost:3000'),
  ALERT_TELEGRAM_BOT_TOKEN: z.string().optional(),
  ALERT_EMAIL_FROM: z.string().email().optional(),
  ALERT_EMAIL_TO: z.string().email().optional(),
});

export type Env = z.infer<typeof envSchema>;

export function loadEnv(source: NodeJS.ProcessEnv = process.env): Env {
  return envSchema.parse(source);
}
