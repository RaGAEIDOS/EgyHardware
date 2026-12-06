import type { Metadata } from 'next';
import { LegalPage } from '@/components/legal-page';
import { getDictionary, getServerLang } from '@/lib/i18n/server';
import { TERMS_SECTIONS } from '@/lib/legal';

export function generateMetadata(): Metadata {
  const lang = getServerLang();
  const dict = getDictionary(lang);
  return {
    title: dict.footer.terms,
    description:
      lang === 'ar'
        ? 'شروط استخدام EgyHardware: طبيعة الخدمة، الأسعار، دقة البيانات، الملكية الفكرية وحدود المسؤولية.'
        : 'EgyHardware terms of use: service scope, prices, data accuracy, intellectual property and liability.',
    alternates: { canonical: '/terms' },
  };
}

export default function TermsPage() {
  const lang = getServerLang();
  const dict = getDictionary(lang);
  return (
    <LegalPage
      title={dict.footer.terms}
      intro={
        lang === 'ar'
          ? 'باستخدامك EgyHardware فإنك توافق على هذه الشروط. الموقع دليل بحث ولا يبيع القطع ولا يتولى أي عملية دفع.'
          : 'By using EgyHardware you agree to these terms. The site is a search directory; it does not sell parts or process payments.'
      }
      sections={TERMS_SECTIONS}
      lang={lang}
      dict={dict}
    />
  );
}
