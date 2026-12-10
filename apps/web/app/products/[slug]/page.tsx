import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Disclaimer } from '@/components/disclaimer';
import { ExternalImage } from '@/components/external-image';
import { CategoryIcon, ClockIcon, ExternalLinkIcon, StoreIcon, TagIcon } from '@/components/icons';
import { PriceHistoryChart } from '@/components/price-history-chart';
import { ProductCard } from '@/components/product-card';
import { SectionHeading } from '@/components/section-heading';
import { CATEGORY_LABELS } from '@/lib/categories';
import { getDictionary, getServerLang } from '@/lib/i18n/server';
import { formatPrice, timeAgo } from '@/lib/format';
import { formatCity } from '@/lib/market/cities';
import { assessMarketDeal, categorySlug, getProductBySlug, getRelatedProducts } from '@/lib/market/repository';
import { cn } from '@/lib/utils';

interface ProductPageProps {
  params: { slug: string };
}

export function generateMetadata({ params }: ProductPageProps): Metadata {
  const lang = getServerLang();
  const dict = getDictionary(lang);
  const product = getProductBySlug(params.slug);
  if (!product) return { title: dict.product.noProduct };
  return {
    title: `${product.name} — ${dict.product.title}`,
    description: `${product.name}: ${product.offers.length} ${dict.product.offers} — ${formatPrice(product.minPriceEgp, lang)}. ${dict.meta.description}`,
    alternates: { canonical: `/products/${product.slug}` },
    openGraph: {
      title: `${product.name} | EgyHardware`,
      description: `${dict.product.title}: ${formatPrice(product.minPriceEgp, lang)} – ${formatPrice(product.maxPriceEgp, lang)}`,
      images: product.imageUrl ? [{ url: product.imageUrl }] : undefined,
    },
  };
}

export default function ProductPage({ params }: ProductPageProps) {
  const lang = getServerLang();
  const dict = getDictionary(lang);
  const product = getProductBySlug(params.slug);
  if (!product) notFound();

  const categoryLabel = lang === 'ar' ? CATEGORY_LABELS[product.category]?.ar : CATEGORY_LABELS[product.category]?.en;
  const related = getRelatedProducts(product, 4);
  const offers = [...product.offers].sort((a, b) => {
    const stock = (entry: typeof a) => (entry.availability === 'in-stock' ? 0 : 1);
    return stock(a) - stock(b) || (a.priceEgp ?? Infinity) - (b.priceEgp ?? Infinity);
  });

  const productJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    category: product.category,
    brand: product.brand ? { '@type': 'Brand', name: product.brand } : undefined,
    image: product.imageUrl ?? undefined,
    offers: {
      '@type': 'AggregateOffer',
      priceCurrency: 'EGP',
      lowPrice: product.minPriceEgp,
      highPrice: product.maxPriceEgp,
      offerCount: product.offers.length,
      availability: 'https://schema.org/InStock',
      offers: product.offers.map((offer) => ({
        '@type': 'Offer',
        price: offer.priceEgp,
        priceCurrency: 'EGP',
        availability:
          offer.availability === 'in-stock' ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
        url: offer.url,
        seller: { '@type': 'Organization', name: offer.sourceName },
      })),
    },
  };

  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: dict.nav.home, item: '/' },
      {
        '@type': 'ListItem',
        position: 2,
        name: categoryLabel,
        item: `/category/${categorySlug(product.category)}`,
      },
      { '@type': 'ListItem', position: 3, name: product.name, item: `/products/${product.slug}` },
    ],
  };

  return (
    <main className="container-page pb-16 pt-6">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(productJsonLd).replace(/</g, '\\u003c') }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd).replace(/</g, '\\u003c') }} />

      <nav className="mb-4 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
        <Link href="/" className="hover:text-foreground">
          {dict.nav.home}
        </Link>
        <span>/</span>
        <Link href={`/category/${categorySlug(product.category)}`} className="hover:text-foreground">
          {categoryLabel}
        </Link>
        <span>/</span>
        <span className="line-clamp-1 font-medium text-foreground">{product.name}</span>
      </nav>

      <section className="grid gap-6 lg:grid-cols-[1fr_1.05fr]">
        <div className="product-stage surface flex min-h-[280px] items-center justify-center overflow-hidden p-4 sm:p-6">
          <ExternalImage
            src={product.imageUrl}
            alt={product.name}
            className="max-h-[380px] w-full object-contain drop-shadow-sm"
            fallback={<CategoryIcon category={product.category} className="h-24 w-24 text-slate-400/60" />}
          />
        </div>

        <div className="flex flex-col">
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={`/category/${categorySlug(product.category)}`}
              className="chip border-primary/25 bg-primary/10 text-primary hover:bg-primary/15"
            >
              <CategoryIcon category={product.category} className="h-3.5 w-3.5" />
              {categoryLabel}
            </Link>
            <span className="chip">{product.offers.length} {dict.product.offers}</span>
            <span className="chip">{product.sources.length} {dict.product.sources}</span>
          </div>

          <h1 className="mt-3 text-2xl font-extrabold leading-tight tracking-tight sm:text-3xl">{product.name}</h1>
          {product.specs ? (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {product.specs.split('·').map((spec) => (
                <span key={spec} className="rounded-md bg-muted px-2 py-1 text-[11px] font-medium text-muted-foreground">
                  {spec.trim()}
                </span>
              ))}
            </div>
          ) : null}

          <div className="mt-5 grid grid-cols-3 gap-2">
            <div className="rounded-xl border border-primary/25 bg-primary/10 px-3 py-2.5">
              <p className="text-[10px] font-semibold text-primary">{dict.product.lowest}</p>
              <p className="mt-0.5 text-base font-extrabold text-primary">{formatPrice(product.minPriceEgp, lang)}</p>
            </div>
            <div className="rounded-xl border border-border/70 bg-card px-3 py-2.5">
              <p className="text-[10px] font-semibold text-muted-foreground">{dict.product.median}</p>
              <p className="mt-0.5 text-base font-extrabold">{formatPrice(product.medianPriceEgp, lang)}</p>
            </div>
            <div className="rounded-xl border border-border/70 bg-card px-3 py-2.5">
              <p className="text-[10px] font-semibold text-muted-foreground">{dict.product.highest}</p>
              <p className="mt-0.5 text-base font-extrabold">{formatPrice(product.maxPriceEgp, lang)}</p>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap gap-2 text-[11px]">
            {product.newMinPriceEgp !== null ? (
              <span className="rounded-full bg-emerald-500/10 px-2.5 py-1 font-semibold text-emerald-700 dark:text-emerald-400">
                {dict.product.newPrice}: {formatPrice(product.newMinPriceEgp, lang)}
              </span>
            ) : null}
            {product.usedMinPriceEgp !== null ? (
              <span className="rounded-full bg-sky-500/10 px-2.5 py-1 font-semibold text-sky-700 dark:text-sky-400">
                {dict.product.usedPrice}: {formatPrice(product.usedMinPriceEgp, lang)}
              </span>
            ) : null}
          </div>

          <div className="mt-5 flex flex-col gap-2 sm:flex-row">
            <a
              href={product.bestOffer.url}
              target="_blank"
              rel="noopener noreferrer nofollow"
              className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-bold text-primary-foreground transition-colors hover:bg-primary/90"
            >
              {dict.product.buy} — {formatPrice(product.bestOffer.priceEgp, lang)}
              <ExternalLinkIcon className="h-4 w-4" />
            </a>
            <a
              href="#offers"
              className="inline-flex h-11 items-center justify-center rounded-xl border border-border bg-card px-4 text-sm font-semibold transition-colors hover:border-primary/40 hover:text-primary"
            >
              {dict.product.compareOffers}
            </a>
          </div>

          <p className="mt-3 flex items-center gap-1.5 text-[11px] text-muted-foreground">
            <ClockIcon className="h-3.5 w-3.5" />
            {dict.product.lastUpdated}: {timeAgo(product.lastUpdated, lang)}
          </p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {product.sources.map((source) => (
              <span key={source} className="chip bg-card">
                <StoreIcon className="h-3 w-3 text-primary" />
                {source}
              </span>
            ))}
          </div>
        </div>
      </section>

      <div className="mt-8 grid gap-5 lg:grid-cols-[1fr_320px]">
        <section id="offers" className="surface scroll-mt-24 overflow-hidden">
          <div className="flex items-center justify-between gap-2 border-b border-border/70 px-4 py-3.5">
            <h2 className="flex items-center gap-2 text-sm font-bold">
              <TagIcon className="h-4 w-4 text-primary" />
              {dict.product.compareOffers}
            </h2>
            <span className="text-[11px] text-muted-foreground">
              {product.offers.length} {dict.product.offerCount}
            </span>
          </div>
          <ul className="divide-y divide-border/60">
            {offers.map((offer) => {
              const deal = assessMarketDeal(offer);
              return (
              <li key={offer.id} className="flex flex-wrap items-center gap-3 px-4 py-3.5 transition-colors hover:bg-muted/40">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">{offer.sourceName}</p>
                  <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-muted-foreground">
                    {formatCity(offer.city, lang) ? <span>{formatCity(offer.city, lang)}</span> : null}
                    <span
                      className={cn(
                        'rounded-full px-1.5 py-0.5 font-semibold',
                        offer.condition === 'new'
                          ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                          : offer.condition === 'used'
                            ? 'bg-sky-500/10 text-sky-700 dark:text-sky-400'
                            : 'bg-violet-500/10 text-violet-700 dark:text-violet-400',
                      )}
                    >
                      {offer.condition === 'new'
                        ? dict.conditions.new
                        : offer.condition === 'used'
                          ? dict.conditions.used
                          : dict.conditions.openBox}
                    </span>
                    {offer.availability === 'out-of-stock' ? (
                      <span className="text-amber-600 dark:text-amber-400">{dict.results.outOfStock}</span>
                    ) : null}
                  </p>
                </div>
                <div className="text-end">
                  <p className="text-base font-extrabold tabular-nums">{formatPrice(offer.priceEgp, lang)}</p>
                  {deal === 'overpriced' || deal === 'overpriced-extreme' ? (
                    <p className="max-w-[11rem] text-[10px] font-bold leading-4 text-rose-600 dark:text-rose-400">
                      {deal === 'overpriced-extreme' ? dict.listing.overpricedExtreme : dict.listing.overpriced}
                    </p>
                  ) : deal === 'good-deal' ? (
                    <p className="text-[10px] font-semibold text-primary">{dict.listing.deal}</p>
                  ) : null}
                </div>
                <a
                  href={offer.url}
                  target="_blank"
                  rel="noopener noreferrer nofollow"
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-background px-3 text-xs font-semibold transition-colors hover:border-primary/40 hover:text-primary"
                >
                  {dict.product.offerFrom}
                  <ExternalLinkIcon className="h-3.5 w-3.5" />
                </a>
              </li>
              );
            })}
          </ul>
          <div className="border-t border-border/60 px-4 py-3 text-[10px] leading-5 text-muted-foreground">
            {dict.product.disclaimer}
          </div>
        </section>

        <aside className="space-y-5">
          <div className="surface p-4">
            <h2 className="text-sm font-bold">{dict.product.history}</h2>
            <p className="mt-0.5 text-[11px] text-muted-foreground">{dict.product.priceHistoryNote}</p>
            <div className="mt-3">
              <PriceHistoryChart data={product.history} emptyLabel={dict.product.noHistory} lang={lang} />
            </div>
          </div>
          <div className="surface p-4">
            <h2 className="text-sm font-bold">{dict.product.sources}</h2>
            <ul className="mt-3 space-y-2">
              {product.sources.map((source) => (
                <li key={source} className="flex items-center gap-2 rounded-lg bg-muted/50 px-2.5 py-2 text-xs">
                  <StoreIcon className="h-3.5 w-3.5 text-primary" />
                  <span className="font-medium">{source}</span>
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </div>

      {related.length > 0 ? (
        <section className="pt-14">
          <SectionHeading title={dict.product.related} />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((entry) => (
              <ProductCard key={entry.slug} product={entry} dict={dict} lang={lang} />
            ))}
          </div>
        </section>
      ) : null}

      <Disclaimer />
    </main>
  );
}
