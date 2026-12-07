'use client';

import { useI18n } from '@/lib/i18n';

export function Disclaimer() {
  const { t } = useI18n();
  return (
    <div className="mt-12 rounded-xl border border-amber-500/40 bg-gradient-to-br from-amber-500/12 to-amber-500/5 p-4 text-sm leading-6 text-amber-700 shadow-sm shadow-amber-500/5 dark:text-amber-400">
      {t('disclaimer.text')}
    </div>
  );
}
