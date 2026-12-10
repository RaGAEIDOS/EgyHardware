const ARABIC_CITIES: Record<string, string> = {
  Cairo: 'القاهرة',
  Giza: 'الجيزة',
  Alexandria: 'الإسكندرية',
  Mansoura: 'المنصورة',
  Tanta: 'طنطا',
  Zagazig: 'الزقازيق',
  Ismailia: 'الإسماعيلية',
  'Port Said': 'بورسعيد',
  Suez: 'السويس',
  Hurghada: 'الغردقة',
  Aswan: 'أسوان',
  Luxor: 'الأقصر',
  Minya: 'المنيا',
  Asyut: 'أسيوط',
  Damietta: 'دمياط',
  '6th of October': '6 أكتوبر',
  Sohag: 'سوهاج',
  Qena: 'قنا',
  'Beni Suef': 'بني سويف',
  Fayoum: 'الفيوم',
  Qalyubia: 'القليوبية',
  'Kafr El Sheikh': 'كفر الشيخ',
  Beheira: 'البحيرة',
  Monufia: 'المنوفية',
  Matrouh: 'مطروح',
  'New Valley': 'الوادي الجديد',
  'North Sinai': 'شمال سيناء',
  'South Sinai': 'جنوب سيناء',
};

export function formatCity(city: string | null | undefined, lang: 'ar' | 'en'): string | null {
  if (!city) return null;
  if (lang === 'ar') return ARABIC_CITIES[city] ?? city;
  return city;
}
