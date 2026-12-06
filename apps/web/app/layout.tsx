import type { Metadata, Viewport } from 'next';
import { Cairo } from 'next/font/google';
import './globals.css';
import { Providers } from '@/components/providers';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { dirFor } from '@/lib/i18n/config';
import { getDictionary, getServerLang } from '@/lib/i18n/server';

const cairo = Cairo({
  subsets: ['arabic', 'latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-cairo',
  display: 'swap',
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://egyhardware.vercel.app';

export function generateMetadata(): Metadata {
  const lang = getServerLang();
  const dict = getDictionary(lang);

  return {
    metadataBase: new URL(siteUrl),
    title: {
      default: dict.meta.title,
      template: '%s | EgyHardware',
    },
    description: dict.meta.description,
    applicationName: 'EgyHardware',
    keywords: [
      'قطع كمبيوتر مصر',
      'كارت شاشة مستعمل',
      'لابتوب مستعمل مصر',
      'أسعار قطع الكمبيوتر',
      'PC parts Egypt',
      'used GPU Egypt',
      'Egypt hardware price comparison',
    ],
    authors: [{ name: 'EgyHardware' }],
    openGraph: {
      type: 'website',
      siteName: 'EgyHardware',
      title: dict.meta.title,
      description: dict.meta.description,
      locale: lang === 'ar' ? 'ar_EG' : 'en_US',
      url: siteUrl,
      images: [{ url: '/og.png', width: 1200, height: 630, alt: 'EgyHardware — PC parts search in Egypt' }],
    },
    twitter: {
      card: 'summary_large_image',
      title: dict.meta.title,
      description: dict.meta.description,
      images: ['/og.png'],
    },
    alternates: {
      canonical: '/',
      languages: {
        ar: '/',
        en: '/?lang=en',
      },
    },
    robots: {
      index: true,
      follow: true,
      googleBot: { index: true, follow: true },
    },
    icons: {
      icon: '/icon.svg',
      apple: '/icon.svg',
    },
  };
}

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f7f9fb' },
    { media: '(prefers-color-scheme: dark)', color: '#0b1220' },
  ],
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const lang = getServerLang();
  const dict = getDictionary(lang);

  return (
    <html lang={lang} dir={dirFor(lang)} className={cairo.variable} suppressHydrationWarning>
      <body className="flex min-h-screen flex-col">
        <Providers initialLang={lang}>
          <SiteHeader />
          <div className="flex-1">{children}</div>
          <SiteFooter dict={dict} lang={lang} />
        </Providers>
      </body>
    </html>
  );
}
