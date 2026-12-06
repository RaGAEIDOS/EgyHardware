import Link from 'next/link';
import type { Dictionary, Lang } from '@/lib/i18n/config';
import type { LegalSection } from '@/lib/legal';
import { InfoIcon } from './icons';

export function LegalPage({
  title,
  intro,
  sections,
  lang,
  dict,
}: {
  title: string;
  intro: string;
  sections: LegalSection[];
  lang: Lang;
  dict: Dictionary;
}) {
  return (
    <main className="container-page pb-16 pt-6">
      <nav className="mb-4 flex items-center gap-1.5 text-xs text-muted-foreground">
        <Link href="/" className="hover:text-foreground">
          {dict.nav.home}
        </Link>
        <span>/</span>
        <span className="font-medium text-foreground">{title}</span>
      </nav>

      <header className="surface relative overflow-hidden p-6 sm:p-9">
        <div className="absolute -end-10 -top-16 h-48 w-48 rounded-full bg-primary/10 blur-3xl" />
        <div className="relative max-w-3xl">
          <span className="chip border-primary/30 bg-primary/10 text-primary">
            <InfoIcon className="h-3.5 w-3.5" />
            {dict.footer.data}
          </span>
          <h1 className="mt-3 text-2xl font-extrabold tracking-tight sm:text-4xl">{title}</h1>
          <p className="mt-3 text-sm leading-7 text-muted-foreground">{intro}</p>
          <p className="mt-2 text-[11px] text-muted-foreground">{dict.footer.disclaimer}</p>
        </div>
      </header>

      <div className="mt-8 grid gap-5 lg:grid-cols-[1fr_280px]">
        <article className="space-y-6">
          {sections.map((section, index) => (
            <section key={section.title.en} className="surface p-5 sm:p-6">
              <h2 className="flex items-baseline gap-2 text-base font-extrabold">
                <span className="text-xs font-bold tabular-nums text-primary">{String(index + 1).padStart(2, '0')}</span>
                {section.title[lang]}
              </h2>
              {section.paragraphs.map((paragraph) => (
                <p key={paragraph.en} className="mt-2.5 text-sm leading-7 text-muted-foreground">
                  {paragraph[lang]}
                </p>
              ))}
            </section>
          ))}
        </article>

        <aside className="space-y-3 lg:sticky lg:top-24 lg:self-start">
          <div className="surface p-4">
            <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">{dict.footer.data}</h2>
            <p className="mt-2 text-xs leading-6 text-muted-foreground">{dict.footer.about}</p>
            <Link
              href="/sources"
              className="mt-3 inline-flex h-9 items-center justify-center rounded-lg border border-border bg-background px-3 text-xs font-semibold transition-colors hover:border-primary/40 hover:text-primary"
            >
              {dict.footer.sources}
            </Link>
          </div>
          <div className="surface p-4 text-xs leading-6 text-muted-foreground">
            <p>{dict.footer.disclaimer}</p>
            <a
              href="https://github.com/RaGAEIDOS/EgyHardware/issues"
              target="_blank"
              rel="noopener noreferrer nofollow"
              className="mt-2 inline-block font-semibold text-primary hover:underline"
            >
              GitHub Issues
            </a>
          </div>
        </aside>
      </div>
    </main>
  );
}
