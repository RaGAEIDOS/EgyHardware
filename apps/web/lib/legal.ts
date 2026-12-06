import type { Lang } from '@/lib/i18n/config';

export interface LegalSection {
  title: Record<Lang, string>;
  paragraphs: Array<Record<Lang, string>>;
}

export const PRIVACY_SECTIONS: LegalSection[] = [
  {
    title: { ar: 'نظرة عامة', en: 'Overview' },
    paragraphs: [
      {
        ar: 'EgyHardware محرك بحث ومقارنة لقطع الكمبيوتر في مصر. لا نبيع القطع، ولا ننشئ حسابات مستخدمين، ولا نطلب بيانات دفع. نعرض بيانات عامة من متاجر وإعلانات مصرية ونعيدك إلى المصدر الأصلي.',
        en: 'EgyHardware is a PC hardware search and comparison engine for Egypt. We do not sell parts, create user accounts, or ask for payment details. We display public data from Egyptian stores and classifieds and send you back to the original source.',
      },
    ],
  },
  {
    title: { ar: 'البيانات التي تظهر في الموقع', en: 'Data shown on the site' },
    paragraphs: [
      {
        ar: 'لكل إعلان نحتفظ بالعنوان والسعر والصورة المصغرة والمدينة ووقت الرصد والرابط إلى الإعلان الأصلي. لا نعيد استضافة صور البائعين ولا ننسخ أوصافهم الكاملة، وتبقى الحقوق لأصحابها.',
        en: 'For each listing we keep the title, price, thumbnail, city, observation time and a link to the original listing. We do not rehost sellers’ images or copy their full descriptions; rights remain with their owners.',
      },
    ],
  },
  {
    title: { ar: 'ملفات تعريف الارتباط والتخزين المحلي', en: 'Cookies and local storage' },
    paragraphs: [
      {
        ar: 'نستخدم ملف تعريف ارتباط واحد لحفظ اللغة المختارة (العربية أو الإنجليزية)، ونستخدم التخزين المحلي في متصفحك لحفظ الوضع الداكن والتجميعات التي تحفظها في استوديو التجميع. هذه البيانات تبقى على جهازك ولا نستخدمها للإعلانات.',
        en: 'We use one cookie to remember your chosen language (Arabic or English), and browser local storage for the dark-mode preference and any builds you save in the build studio. This data stays on your device and is not used for advertising.',
      },
      {
        ar: 'لإظهار عدد الزوار الذين يشاهدون الموقع الآن نستخدم معرّف عشوائي يولّده المتصفح ويُحفظ في التخزين المحلي، ونحدّث آخر ظهور كل جلسة كل 30 ثانية. نحتفظ فقط بآخر تحديث لكل جلسة ولا نخزّن عنوان IP أو بيانات شخصية مع بيانات التتبع.',
        en: 'To show how many visitors are online we use a random browser-generated identifier kept in local storage and update the last heartbeat roughly every 30 seconds. We only keep the latest heartbeat per session and do not store IP addresses or personal data along with these counts.',
      },
    ],
  },
  {
    title: { ar: 'سجلات الاستضافة والتحليلات', en: 'Hosting logs and analytics' },
    paragraphs: [
      {
        ar: 'قد يسجل مزود الاستضافة عنوان IP ووكيل المستخدم ووقت الطلب لأغراض الأمان وتشخيص الأعطال. لا نبيع بيانات الزوار ولا نشاركها مع وسطاء إعلانات.',
        en: 'Our hosting provider may log IP address, user agent and request time for security and troubleshooting. We do not sell visitor data or share it with advertising brokers.',
      },
    ],
  },
  {
    title: { ar: 'الروابط الخارجية', en: 'External links' },
    paragraphs: [
      {
        ar: 'عند الضغط على «عرض الإعلان» تنتقل إلى موقع البائع، وتنطبق سياسات الخصوصية والشروط الخاصة به. راجعها قبل إرسال أي بيانات شخصية.',
        en: 'When you press “View listing” you leave for the seller’s site, where their privacy policy and terms apply. Review them before sharing personal data.',
      },
    ],
  },
  {
    title: { ar: 'طلبات الإزالة والتواصل', en: 'Removal requests and contact' },
    paragraphs: [
      {
        ar: 'إذا كنت مالك متجر أو إعلان وتريد تصحيح بيانات أو إزالة إعلان، افتح طلباً على صفحة مشاكل المشروع على GitHub وسنراجعه. لا نحتفظ ببيانات تواصل خاصة.',
        en: 'If you own a store or listing and want data corrected or a listing removed, open an issue on the project’s GitHub issues page and we will review it. We do not keep private contact databases.',
      },
    ],
  },
  {
    title: { ar: 'تحديثات السياسة', en: 'Policy updates' },
    paragraphs: [
      {
        ar: 'قد نحدّث هذه السياسة عند تغيير طريقة جمع البيانات أو عرضها. تاريخ آخر مراجعة: ديسمبر 2026.',
        en: 'We may update this policy when data collection or display changes. Last reviewed: December 2026.',
      },
    ],
  },
];

export const TERMS_SECTIONS: LegalSection[] = [
  {
    title: { ar: 'طبيعة الخدمة', en: 'What the service is' },
    paragraphs: [
      {
        ar: 'EgyHardware دليل بحث ومقارنة. نحن لسنا بائعاً ولا وسيطاً ولا طرفاً في أي صفقة. أي شراء يتم مباشرة بينك وبين البائع على موقعه.',
        en: 'EgyHardware is a search and comparison directory. We are not a seller, broker or party to any transaction. Any purchase happens directly between you and the seller on their site.',
      },
    ],
  },
  {
    title: { ar: 'الأسعار والتوافر', en: 'Prices and availability' },
    paragraphs: [
      {
        ar: 'الأسعار إرشادية وموجودة وقت الرصد فقط. قد تتغير أو تنتهي الكمية دون إشعار، وقد تكون هناك أخطاء في التحويل أو التصنيف. تحقق دائماً من السعر والتوافر على الإعلان الأصلي قبل الدفع.',
        en: 'Prices are indicative and reflect the time of collection only. They may change or sell out without notice, and conversion or classification errors can occur. Always confirm price and availability on the original listing before paying.',
      },
    ],
  },
  {
    title: { ar: 'دقة البيانات', en: 'Data accuracy' },
    paragraphs: [
      {
        ar: 'نبذل جهداً معقولاً لتنظيف العناوين وإزالة التكرار، لكننا لا نضمن اكتمال أو دقة كل إعلان. بعض القطع مستعملة أو كسر زيرو، والحالة مذكورة كتقدير من نص الإعلان.',
        en: 'We make a reasonable effort to clean titles and remove duplicates, but we do not guarantee that every listing is complete or accurate. Some parts are used or open-box, and condition is estimated from the listing text.',
      },
    ],
  },
  {
    title: { ar: 'الملكية الفكرية', en: 'Intellectual property' },
    paragraphs: [
      {
        ar: 'أسماء المتاجر والعلامات التجارية والصور مملوكة لأصحابها. نعرض الصور المصغرة كروابط خارجية لأغراض التعريف فقط، ويمكن لمالك الحق طلب الإزالة.',
        en: 'Store names, trademarks and images belong to their owners. We display thumbnails as external links for identification only, and a rights holder can request removal.',
      },
    ],
  },
  {
    title: { ar: 'الاستخدام المقبول', en: 'Acceptable use' },
    paragraphs: [
      {
        ar: 'لا يجوز إساءة استخدام الموقع أو الواجهات البرمجية أو محاولة تعطيل الخدمة. زيارة الروابط الخارجية تخضع لشروط تلك المواقع.',
        en: 'You may not abuse the site or APIs or attempt to disrupt the service. Visiting external links is subject to those sites’ terms.',
      },
    ],
  },
  {
    title: { ar: 'حدود المسؤولية', en: 'Limitation of liability' },
    paragraphs: [
      {
        ar: 'الخدمة مقدمة «كما هي». لا نتحمل مسؤولية خسارة أو نزاع أو ضرر ناتج عن صفقة مع بائع خارجي أو عن قرار شراء مبني على بيانات قد تكون غير محدثة.',
        en: 'The service is provided “as is”. We are not liable for loss, dispute or damage arising from a transaction with an external seller or a purchase decision based on data that may be outdated.',
      },
    ],
  },
  {
    title: { ar: 'القانون والتغييرات', en: 'Law and changes' },
    paragraphs: [
      {
        ar: 'تُفسر هذه الشروط وفق قوانين جمهورية مصر العربية. قد نحدّث الشروط أو الموقع في أي وقت. تاريخ آخر مراجعة: ديسمبر 2026.',
        en: 'These terms are governed by the laws of the Arab Republic of Egypt. We may update the terms or the site at any time. Last reviewed: December 2026.',
      },
    ],
  },
];
