'use client';

import { useI18n } from '@/lib/i18n';

export function Disclaimer() {
  const { t } = useI18n();
  return (
    <div className="mt-12 rounded-xl border border-amber-500/50 bg-amber-500/10 p-4 text-sm text-amber-700 dark:text-amber-400">
      {t('disclaimer.text')}
    </div>
  );
}
