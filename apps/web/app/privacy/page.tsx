import type { Metadata } from 'next';
import { LegalPage } from '@/components/legal-page';
import { getDictionary, getServerLang } from '@/lib/i18n/server';
import { PRIVACY_SECTIONS } from '@/lib/legal';

export function generateMetadata(): Metadata {
  const lang = getServerLang();
  const dict = getDictionary(lang);
  return {
    title: dict.footer.privacy,
    description:
      lang === 'ar'
        ? 'سياسة خصوصية EgyHardware: ما نعرضه، ملفات تعريف الارتباط، التخزين المحلي، والروابط الخارجية.'
        : 'EgyHardware privacy policy: what we display, cookies, local storage and external links.',
    alternates: { canonical: '/privacy' },
  };
}

export default function PrivacyPage() {
  const lang = getServerLang();
  const dict = getDictionary(lang);
  return (
    <LegalPage
      title={dict.footer.privacy}
      intro={
        lang === 'ar'
          ? 'نحترم خصوصيتك. توضح هذه الصفحة البيانات التي نعرضها، والبيانات التي تبقى على جهازك، وكيف تتعامل مع الروابط الخارجية.'
          : 'We respect your privacy. This page explains the data we display, what stays on your device, and how external links are handled.'
      }
      sections={PRIVACY_SECTIONS}
      lang={lang}
      dict={dict}
    />
  );
}
