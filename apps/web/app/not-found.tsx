import Link from 'next/link';
import { SearchIcon, SparkIcon } from '@/components/icons';
import { getDictionary, getServerLang } from '@/lib/i18n/server';

export default function NotFound() {
  const lang = getServerLang();
  const dict = getDictionary(lang);

  return (
    <main className="container-page flex min-h-[60vh] flex-col items-center justify-center pb-16 pt-10 text-center">
      <span className="inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-emerald-400 text-primary-foreground shadow-lg shadow-primary/25">
        <SparkIcon className="h-8 w-8" />
      </span>
      <p className="mt-5 text-6xl font-extrabold tracking-tight text-primary">404</p>
      <h1 className="mt-2 text-2xl font-extrabold tracking-tight sm:text-3xl">{dict.notFound.title}</h1>
      <p className="mt-2 max-w-md text-sm leading-7 text-muted-foreground">{dict.notFound.body}</p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
        <Link
          href="/results"
          className="inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-bold text-primary-foreground transition-colors hover:bg-primary/90"
        >
          <SearchIcon className="h-4 w-4" />
          {dict.notFound.cta}
        </Link>
        <Link
          href="/"
          className="inline-flex h-10 items-center rounded-xl border border-border bg-background px-4 text-sm font-semibold transition-colors hover:border-primary/40 hover:text-primary"
        >
          {dict.common.home}
        </Link>
      </div>
    </main>
  );
}
