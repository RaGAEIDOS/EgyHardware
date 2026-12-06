import type { Metadata } from 'next';
import { BuildStudio } from '@/components/build-studio';
import { getBuilderOptions, parseBuildIds } from '@/lib/builder/options';
import { getDictionary, getServerLang } from '@/lib/i18n/server';
import { firstParam, type RawParams } from '@/lib/market/params';

interface BuilderPageProps {
  searchParams?: RawParams;
}

export function generateMetadata(): Metadata {
  const lang = getServerLang();
  const dict = getDictionary(lang);
  return {
    title: dict.builder.title,
    description: dict.builder.subtitle,
    alternates: { canonical: '/builder' },
    openGraph: {
      title: `${dict.builder.title} — EgyHardware`,
      description: dict.builder.subtitle,
      type: 'website',
    },
  };
}

export default function BuilderPage({ searchParams }: BuilderPageProps) {
  const lang = getServerLang();
  const dict = getDictionary(lang);
  const options = getBuilderOptions();
  const initialIds = parseBuildIds(firstParam(searchParams?.b));
  const budgetParam = Number(firstParam(searchParams?.budget));
  const initialBudget = Number.isFinite(budgetParam) && budgetParam > 0 ? Math.round(budgetParam) : null;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: `${dict.builder.title} — EgyHardware`,
    description: dict.builder.subtitle,
    applicationCategory: 'UtilitiesApplication',
    operatingSystem: 'Web',
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'EGP' },
    inLanguage: lang,
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
      />
      <BuildStudio options={options} initialIds={initialIds} initialBudget={initialBudget} />
    </>
  );
}
