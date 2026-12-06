import rawSources from './sources.json';

export type SourceType = 'store' | 'classified' | 'social';
export type SourceCondition = 'new' | 'used' | 'mixed' | 'open-box';
export type SourceAccess = 'public-api' | 'public-pages' | 'google-index' | 'deep-link';
export type SourceGroup = 'classifieds' | 'used' | 'retail' | 'social' | 'discovery';

export interface SourceDefinition {
  id: string;
  name: string;
  nameAr: string;
  domain: string | null;
  homepage: string;
  type: SourceType;
  condition: SourceCondition;
  access: SourceAccess;
  group: SourceGroup;
  priority: number;
  searchTemplate?: string;
  noteAr: string;
  noteEn: string;
}

export const SOURCE_DEFINITIONS = rawSources as SourceDefinition[];

const byId = new Map(SOURCE_DEFINITIONS.map((source) => [source.id, source]));

export function getSourceDefinition(id: string): SourceDefinition | undefined {
  return byId.get(id);
}

export function getSourceName(id: string, lang: 'ar' | 'en' = 'ar'): string {
  const source = byId.get(id);
  if (!source) return id;
  return lang === 'ar' ? source.nameAr : source.name;
}

export function directSearchUrl(source: SourceDefinition, query: string): string | null {
  if (!source.searchTemplate) return null;
  return source.searchTemplate.replace('{q}', encodeURIComponent(query.trim()));
}

export function googleSearchUrl(source: SourceDefinition, query: string): string {
  const q = query.trim();
  if (source.domain) {
    return `https://www.google.com/search?q=${encodeURIComponent(`site:${source.domain} ${q}`)}`;
  }
  return `https://www.google.com/search?q=${encodeURIComponent(`${source.name} ${q} مصر`)}`;
}

/** A direct search link when available, otherwise a Google discovery link. */
export function sourceSearchUrl(source: SourceDefinition, query: string): string {
  return directSearchUrl(source, query) ?? googleSearchUrl(source, query);
}

export interface SourceLink {
  source: SourceDefinition;
  url: string;
  googleUrl: string;
}

export function sourceLinksForQuery(query: string, limit = 16): SourceLink[] {
  const q = query.trim();
  return [...SOURCE_DEFINITIONS]
    .filter((source) => source.id !== 'google-discovery')
    .sort((a, b) => b.priority - a.priority)
    .slice(0, limit)
    .map((source) => ({
      source,
      url: sourceSearchUrl(source, q),
      googleUrl: googleSearchUrl(source, q),
    }));
}

export const SOURCE_GROUP_LABELS: Record<SourceGroup, { ar: string; en: string; descriptionAr: string; descriptionEn: string }> = {
  classifieds: {
    ar: 'الإعلانات المبوبة',
    en: 'Classifieds',
    descriptionAr: 'أسواق عامة فيها كميات كبيرة من المستعمل، مع روابط للإعلان الأصلي.',
    descriptionEn: 'General marketplaces with large used inventory and links to the original ad.',
  },
  used: {
    ar: 'متاجر المستعمل والمستورد',
    en: 'Used & refurbished stores',
    descriptionAr: 'متاجر متخصصة في المستعمل المستورد، Open-Box، والدرجات A/B.',
    descriptionEn: 'Specialists in imported used, open-box and graded A/B hardware.',
  },
  retail: {
    ar: 'متاجر التجزئة والقطع الجديدة',
    en: 'Retail & new parts',
    descriptionAr: 'قطع جديدة بضمان، وتجميعات جاهزة من متاجر مصرية.',
    descriptionEn: 'New parts with warranty and ready builds from Egyptian retailers.',
  },
  social: {
    ar: 'المجتمعات الاجتماعية',
    en: 'Social marketplaces',
    descriptionAr: 'فيسبوك ماركت بليس ومجموعات بيع وشراء. نعرض روابط البحث فقط.',
    descriptionEn: 'Facebook Marketplace and trading groups. Search links only.',
  },
  discovery: {
    ar: 'طبقة الاكتشاف',
    en: 'Discovery layer',
    descriptionAr: 'جوجل يوسّع نطاق البحث ليجد صفحات ومتاجر لم نعرفها بعد.',
    descriptionEn: 'Google widens discovery to pages and stores we do not crawl directly.',
  },
};

export function sourcesByGroup(): Record<SourceGroup, SourceDefinition[]> {
  const groups: Record<SourceGroup, SourceDefinition[]> = {
    classifieds: [],
    used: [],
    retail: [],
    social: [],
    discovery: [],
  };
  for (const source of SOURCE_DEFINITIONS) {
    groups[source.group].push(source);
  }
  for (const key of Object.keys(groups) as SourceGroup[]) {
    groups[key].sort((a, b) => b.priority - a.priority);
  }
  return groups;
}

export function sourceForDomain(domain: string): SourceDefinition | undefined {
  const normalized = domain.replace(/^www\./i, '').toLowerCase();
  return SOURCE_DEFINITIONS.find((source) => {
    if (!source.domain) return false;
    const candidate = source.domain.replace(/^www\./i, '').toLowerCase();
    return normalized === candidate || normalized.endsWith(`.${candidate}`) || candidate.endsWith(`.${normalized}`);
  });
}
