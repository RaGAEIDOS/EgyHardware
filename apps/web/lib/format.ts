export function formatPrice(egp: number | null | undefined, lang: 'ar' | 'en' = 'ar'): string {
  if (egp === null || egp === undefined) return '—';
  const formatted = new Intl.NumberFormat(lang === 'ar' ? 'ar-EG' : 'en-EG', {
    maximumFractionDigits: 0,
  }).format(egp);
  const label = lang === 'ar' ? 'ج.م' : 'EGP';
  return `${formatted} ${label}`;
}

export function timeAgo(iso: string | Date, lang: 'ar' | 'en'): string {
  const seconds = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  let unit: Intl.RelativeTimeFormatUnit = 'year';
  let secondsPerUnit = 31536000;
  if (seconds < 60) {
    unit = 'second';
    secondsPerUnit = 1;
  } else if (seconds < 3600) {
    unit = 'minute';
    secondsPerUnit = 60;
  } else if (seconds < 86400) {
    unit = 'hour';
    secondsPerUnit = 3600;
  } else if (seconds < 2592000) {
    unit = 'day';
    secondsPerUnit = 86400;
  } else if (seconds < 31536000) {
    unit = 'month';
    secondsPerUnit = 2592000;
  }
  const value = Math.floor(seconds / secondsPerUnit);
  const rtf = new Intl.RelativeTimeFormat(lang, { numeric: 'auto' });
  const translated = rtf.format(value, unit);
  return lang === 'ar' ? `منذ ${translated}` : translated;
}
