import type { MetadataRoute } from 'next';
import { CATEGORIES } from '@/lib/categories';
import { getCatalogMeta, getProducts, categorySlug } from '@/lib/market/repository';

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://egyhardware.vercel.app';

export default function sitemap(): MetadataRoute.Sitemap {
  const meta = getCatalogMeta();
  const lastModified = new Date(meta.generatedAt);

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${siteUrl}/`, lastModified, changeFrequency: 'hourly', priority: 1 },
    { url: `${siteUrl}/results`, lastModified, changeFrequency: 'hourly', priority: 0.9 },
    { url: `${siteUrl}/used`, lastModified, changeFrequency: 'hourly', priority: 0.9 },
    { url: `${siteUrl}/builder`, lastModified, changeFrequency: 'weekly', priority: 0.8 },
    { url: `${siteUrl}/categories`, lastModified, changeFrequency: 'weekly', priority: 0.8 },
    { url: `${siteUrl}/sources`, lastModified, changeFrequency: 'weekly', priority: 0.7 },
    { url: `${siteUrl}/privacy`, lastModified, changeFrequency: 'yearly', priority: 0.2 },
    { url: `${siteUrl}/terms`, lastModified, changeFrequency: 'yearly', priority: 0.2 },
  ];

  const categories: MetadataRoute.Sitemap = CATEGORIES.map((category) => ({
    url: `${siteUrl}/category/${categorySlug(category)}`,
    lastModified,
    changeFrequency: 'daily',
    priority: 0.8,
  }));

  const products: MetadataRoute.Sitemap = getProducts().slice(0, 5000).map((product) => ({
    url: `${siteUrl}/products/${product.slug}`,
    lastModified: new Date(product.lastUpdated),
    changeFrequency: 'daily',
    priority: 0.7,
  }));

  return [...staticRoutes, ...categories, ...products];
}
