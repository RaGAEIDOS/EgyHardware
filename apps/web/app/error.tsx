'use client';

import Link from 'next/link';
import { AlertIcon } from '@/components/icons';
import { useI18n } from '@/lib/i18n';

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const { t } = useI18n();

  return (
    <main className="container-page flex min-h-[60vh] flex-col items-center justify-center pb-16 pt-10 text-center">
      <span className="inline-flex h-16 w-16 items-center justify-center rounded-2xl border border-destructive/30 bg-destructive/10 text-destructive">
        <AlertIcon className="h-8 w-8" />
      </span>
      <h1 className="mt-5 text-2xl font-extrabold tracking-tight sm:text-3xl">{t('error.title')}</h1>
      <p className="mt-2 max-w-md text-sm leading-7 text-muted-foreground">{t('error.body')}</p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
        <button
          type="button"
          onClick={reset}
          className="inline-flex h-10 items-center rounded-xl bg-primary px-4 text-sm font-bold text-primary-foreground transition-colors hover:bg-primary/90"
        >
          {t('error.retry')}
        </button>
        <Link
          href="/"
          className="inline-flex h-10 items-center rounded-xl border border-border bg-background px-4 text-sm font-semibold transition-colors hover:border-primary/40 hover:text-primary"
        >
          {t('common.home')}
        </Link>
      </div>
    </main>
  );
}
