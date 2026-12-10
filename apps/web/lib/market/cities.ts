export interface EgyptGovernorate {
  en: string;
  ar: string;
}

/** All 27 Egyptian governorates in official order. */
export const EGYPT_GOVERNORATES: EgyptGovernorate[] = [
  { en: 'Cairo', ar: 'القاهرة' },
  { en: 'Giza', ar: 'الجيزة' },
  { en: 'Alexandria', ar: 'الإسكندرية' },
  { en: 'Dakahlia', ar: 'الدقهلية' },
  { en: 'Red Sea', ar: 'البحر الأحمر' },
  { en: 'Beheira', ar: 'البحيرة' },
  { en: 'Fayoum', ar: 'الفيوم' },
  { en: 'Gharbia', ar: 'الغربية' },
  { en: 'Ismailia', ar: 'الإسماعيلية' },
  { en: 'Monufia', ar: 'المنوفية' },
  { en: 'Minya', ar: 'المنيا' },
  { en: 'Qalyubia', ar: 'القليوبية' },
  { en: 'New Valley', ar: 'الوادي الجديد' },
  { en: 'Suez', ar: 'السويس' },
  { en: 'Aswan', ar: 'أسوان' },
  { en: 'Asyut', ar: 'أسيوط' },
  { en: 'Beni Suef', ar: 'بني سويف' },
  { en: 'Port Said', ar: 'بورسعيد' },
  { en: 'Damietta', ar: 'دمياط' },
  { en: 'Sharqia', ar: 'الشرقية' },
  { en: 'South Sinai', ar: 'جنوب سيناء' },
  { en: 'Kafr El Sheikh', ar: 'كفر الشيخ' },
  { en: 'Matrouh', ar: 'مطروح' },
  { en: 'Luxor', ar: 'الأقصر' },
  { en: 'Qena', ar: 'قنا' },
  { en: 'North Sinai', ar: 'شمال سيناء' },
  { en: 'Sohag', ar: 'سوهاج' },
];

export const GOVERNORATE_NAMES = new Set(EGYPT_GOVERNORATES.map((governorate) => governorate.en));

/** City-level names that are not governorate capitals keep their own Arabic labels. */
const CITY_ALIASES: Record<string, string> = {
  '6th of October': '6 أكتوبر',
  'Sharm El Sheikh': 'شرم الشيخ',
  Mansoura: 'المنصورة',
  Tanta: 'طنطا',
  Zagazig: 'الزقازيق',
  Hurghada: 'الغردقة',
};

const ARABIC_CITIES: Record<string, string> = { ...CITY_ALIASES };
for (const governorate of EGYPT_GOVERNORATES) {
  ARABIC_CITIES[governorate.en] = governorate.ar;
}

export function formatCity(city: string | null | undefined, lang: 'ar' | 'en'): string | null {
  if (!city) return null;
  if (lang === 'ar') return ARABIC_CITIES[city] ?? city;
  return city;
}
