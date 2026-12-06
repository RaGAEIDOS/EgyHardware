'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { useI18n } from '@/lib/i18n';
import { formatPrice } from '@/lib/format';
import { formatCity } from '@/lib/market/cities';
import { cn } from '@/lib/utils';
import { assessBuild, partFitsBuild } from '@/lib/builder/compatibility';
import { buildPreset, type PresetKind } from '@/lib/builder/presets';
import {
  BUILDER_SLOTS,
  SLOT_META,
  type BuildPart,
  type BuildSelection,
  type BuilderOptions,
  type BuilderSlot,
  type SavedBuild,
} from '@/lib/builder/types';
import { ExternalImage } from './external-image';
import {
  AlertIcon,
  CartIcon,
  CategoryIcon,
  CheckCircleIcon,
  CloseIcon,
  CopyIcon,
  ExternalLinkIcon,
  InfoIcon,
  PlusIcon,
  SaveIcon,
  SearchIcon,
  ShareIcon,
  SparkIcon,
  TrashIcon,
} from './icons';

const SAVED_KEY = 'egyhardware-builds-v1';

const SLOT_ORDER: BuilderSlot[] = [
  'cpu',
  'motherboard',
  'ram',
  'gpu',
  'cooling',
  'psu',
  'case',
  'ssd',
  'hdd',
  'monitor',
];

const REQUIRED_SLOTS = SLOT_ORDER.filter((slot) => SLOT_META[slot].required);

const PRESET_OPTIONS: Array<[PresetKind, string]> = [
  ['budget', 'builder.presetBudget'],
  ['balanced', 'builder.presetBalanced'],
  ['performance', 'builder.presetPerformance'],
];

function selectionFromIds(options: BuilderOptions, ids: string[]): BuildSelection {
  const wanted = new Set(ids);
  const selection: BuildSelection = {};
  if (wanted.size === 0) return selection;
  for (const slot of BUILDER_SLOTS) {
    for (const part of options[slot]) {
      if (wanted.has(part.id) && !selection[slot]) {
        selection[slot] = part;
        break;
      }
    }
  }
  return selection;
}

function formatCapacity(part: BuildPart): string | null {
  if (!part.capacityGb) return null;
  return part.capacityGb >= 1024 ? `${Math.round(part.capacityGb / 102.4) / 10}TB` : `${part.capacityGb}GB`;
}

function specChips(part: BuildPart): string[] {
  return [
    part.socket,
    part.ramType,
    part.wattage ? `${part.wattage}W` : null,
    part.formFactor,
    formatCapacity(part),
  ].filter((value): value is string => Boolean(value));
}

function conditionKey(condition: BuildPart['condition']): string {
  if (condition === 'new') return 'conditions.new';
  if (condition === 'used') return 'conditions.used';
  return 'conditions.openBox';
}

function scoreClasses(score: ReturnType<typeof assessBuild>['score']): string {
  if (score === 'compatible') return 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300';
  if (score === 'warning') return 'border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300';
  if (score === 'incompatible') return 'border-destructive/40 bg-destructive/10 text-destructive';
  return 'border-border bg-muted text-muted-foreground';
}

export function BuildStudio({
  options,
  initialIds,
  initialBudget,
}: {
  options: BuilderOptions;
  initialIds: string[];
  initialBudget: number | null;
}) {
  const { t, lang } = useI18n();
  const [selection, setSelection] = useState<BuildSelection>(() => selectionFromIds(options, initialIds));
  const [budget, setBudget] = useState(initialBudget ? String(initialBudget) : '');
  const [activeSlot, setActiveSlot] = useState<BuilderSlot | null>(null);
  const [pickerSearch, setPickerSearch] = useState('');
  const [pickerCondition, setPickerCondition] = useState('all');
  const [pickerSort, setPickerSort] = useState<'price' | 'newest'>('price');
  const [showIncompatible, setShowIncompatible] = useState(false);
  const [savedBuilds, setSavedBuilds] = useState<SavedBuild[]>([]);
  const [saveName, setSaveName] = useState('');
  const [notice, setNotice] = useState<{ key: string; tone: 'ok' | 'error' } | null>(null);

  const assessment = useMemo(() => assessBuild(selection), [selection]);
  const selectedParts = useMemo(
    () => SLOT_ORDER.map((slot) => selection[slot]).filter((part): part is BuildPart => Boolean(part)),
    [selection],
  );
  const budgetNumber = Number(budget) > 0 ? Number(budget) : 0;
  const remaining = budgetNumber > 0 ? budgetNumber - assessment.totalEgp : null;
  const budgetPercent = budgetNumber > 0 ? Math.min(100, Math.round((assessment.totalEgp / budgetNumber) * 100)) : 0;
  const totalUsed = selectedParts
    .filter((part) => part.condition === 'used')
    .reduce((sum, part) => sum + part.priceEgp, 0);
  const totalNew = selectedParts
    .filter((part) => part.condition === 'new')
    .reduce((sum, part) => sum + part.priceEgp, 0);

  const scoreLabel =
    assessment.score === 'compatible'
      ? t('builder.compatible')
      : assessment.score === 'warning'
        ? t('builder.warning')
        : assessment.score === 'incompatible'
          ? t('builder.incompatible')
          : t('builder.buildEmpty');

  const requiredSelected = REQUIRED_SLOTS.filter((slot) => selection[slot]).length;
  const requiredPercent = Math.round((requiredSelected / REQUIRED_SLOTS.length) * 100);
  const presetSummaries = useMemo(
    () =>
      PRESET_OPTIONS.map(([kind, label]) => ({
        kind,
        label,
        totalEgp: assessBuild(buildPreset(options, kind)).totalEgp,
      })),
    [options],
  );

  const pickerOptions = useMemo(() => {
    if (!activeSlot) return [];
    const query = pickerSearch.trim().toLowerCase();
    const items = options[activeSlot]
      .filter((part) => {
        if (!showIncompatible && !partFitsBuild(selection, activeSlot, part)) return false;
        if (pickerCondition !== 'all' && part.condition !== pickerCondition) return false;
        if (!query) return true;
        const haystack = [part.name, part.title, part.brand, part.model, part.specs, part.sourceName]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        return haystack.includes(query);
      })
      .sort((a, b) => {
        if (pickerSort === 'newest') return new Date(b.lastSeen).getTime() - new Date(a.lastSeen).getTime();
        return a.priceEgp - b.priceEgp || a.name.localeCompare(b.name);
      });
    return items;
  }, [activeSlot, options, pickerCondition, pickerSearch, pickerSort, selection, showIncompatible]);

  const displayedGroups = useMemo(
    () =>
      [
        { key: 'builder.groupCore', slots: SLOT_ORDER.filter((slot) => SLOT_META[slot].group === 'core') },
        { key: 'builder.groupStorage', slots: SLOT_ORDER.filter((slot) => SLOT_META[slot].group === 'storage') },
        { key: 'builder.groupExtras', slots: SLOT_ORDER.filter((slot) => SLOT_META[slot].group === 'extras') },
      ].filter((group) => group.slots.length > 0),
    [],
  );

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(SAVED_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as SavedBuild[];
      if (Array.isArray(parsed)) setSavedBuilds(parsed.filter((entry) => Array.isArray(entry.ids)));
    } catch {
      // localStorage can be disabled; the studio still works without saved builds.
    }
  }, []);

  useEffect(() => {
    if (initialIds.length > 0) setNotice({ key: 'builder.loadShared', tone: 'ok' });
  }, [initialIds.length]);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 3200);
    return () => window.clearTimeout(timer);
  }, [notice]);

  useEffect(() => {
    if (!activeSlot) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, [activeSlot]);

  function persistSaved(next: SavedBuild[]) {
    setSavedBuilds(next);
    try {
      window.localStorage.setItem(SAVED_KEY, JSON.stringify(next));
    } catch {
      setNotice({ key: 'common.error', tone: 'error' });
    }
  }

  function openPicker(slot: BuilderSlot) {
    setPickerSearch('');
    setPickerCondition('all');
    setPickerSort('price');
    setActiveSlot(slot);
  }

  function choosePart(slot: BuilderSlot, part: BuildPart) {
    setSelection((current) => ({ ...current, [slot]: part }));
    setActiveSlot(null);
  }

  function removePart(slot: BuilderSlot) {
    setSelection((current) => {
      const next = { ...current };
      delete next[slot];
      return next;
    });
  }

  function clearBuild() {
    setSelection({});
    setBudget('');
    setNotice(null);
  }

  function applyPreset(kind: PresetKind) {
    setSelection(buildPreset(options, kind));
    setActiveSlot(null);
    setNotice({ key: 'builder.presetHint', tone: 'ok' });
  }

  function saveBuild() {
    if (selectedParts.length === 0) {
      setNotice({ key: 'builder.empty', tone: 'error' });
      return;
    }
    const entry: SavedBuild = {
      id:
        typeof crypto !== 'undefined' && 'randomUUID' in crypto
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random().toString(36).slice(2)}`,
      name: saveName.trim() || t('builder.saveNamePlaceholder'),
      totalEgp: assessment.totalEgp,
      budget: budgetNumber > 0 ? budgetNumber : null,
      ids: selectedParts.map((part) => part.id),
      createdAt: new Date().toISOString(),
    };
    persistSaved([entry, ...savedBuilds]);
    setSaveName('');
    setNotice({ key: 'builder.saved', tone: 'ok' });
  }

  function loadSaved(entry: SavedBuild) {
    setSelection(selectionFromIds(options, entry.ids));
    setBudget(entry.budget ? String(entry.budget) : '');
    setNotice({ key: 'builder.loadShared', tone: 'ok' });
  }

  function deleteSaved(id: string) {
    persistSaved(savedBuilds.filter((entry) => entry.id !== id));
  }

  async function copyText(value: string): Promise<boolean> {
    try {
      await navigator.clipboard.writeText(value);
      return true;
    } catch {
      return false;
    }
  }

  async function shareBuild() {
    if (selectedParts.length === 0) {
      setNotice({ key: 'builder.empty', tone: 'error' });
      return;
    }
    const ids = selectedParts.map((part) => part.id).join('.');
    const query = `?b=${encodeURIComponent(ids)}${budgetNumber > 0 ? `&budget=${budgetNumber}` : ''}`;
    const ok = await copyText(`${window.location.origin}/builder${query}`);
    setNotice({ key: ok ? 'builder.copied' : 'builder.copyFailed', tone: ok ? 'ok' : 'error' });
  }

  async function copyBuyList() {
    if (selectedParts.length === 0) {
      setNotice({ key: 'builder.buyListEmpty', tone: 'error' });
      return;
    }
    const lines = [
      `EgyHardware — ${t('builder.title')}`,
      '',
      ...selectedParts.map(
        (part) =>
          `${t(`builder.slot.${part.slot}`)}: ${part.name} — ${formatPrice(part.priceEgp, lang)} — ${
            lang === 'ar' ? part.sourceNameAr : part.sourceName
          } — ${part.url}`,
      ),
      '',
      `${t('builder.total')}: ${formatPrice(assessment.totalEgp, lang)}`,
    ];
    const ok = await copyText(lines.join('\n'));
    setNotice({ key: ok ? 'builder.copyListDone' : 'builder.copyFailed', tone: ok ? 'ok' : 'error' });
  }

  function renderSlot(slot: BuilderSlot) {
    const selected = selection[slot];
    const label = t(`builder.slot.${slot}`);
    const required = SLOT_META[slot].required;
    const chips = selected ? specChips(selected) : [];
    const city = selected ? formatCity(selected.city, lang) : null;

    return (
      <div key={slot} className="surface overflow-hidden">
        <div className="flex items-center justify-between gap-2 border-b border-border/60 px-3 py-2">
          <span className="flex min-w-0 items-center gap-1.5 text-xs font-bold">
            <CategoryIcon category={SLOT_META[slot].category} className="h-3.5 w-3.5 shrink-0 text-primary" />
            <span className="truncate">{label}</span>
          </span>
          <span
            className={cn(
              'shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-semibold',
              required ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground',
            )}
          >
            {required ? t('builder.required') : t('builder.optional')}
          </span>
        </div>

        {selected ? (
          <div className="p-3">
            <button
              type="button"
              onClick={() => openPicker(slot)}
              className="flex w-full items-start gap-3 text-start"
              aria-label={`${t('builder.change')} ${label}`}
            >
              <span className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border/60 bg-muted/60">
                <ExternalImage
                  src={selected.imageUrl}
                  alt={selected.name}
                  className="h-full w-full object-contain p-1"
                  fallback={<CategoryIcon category={selected.category} className="h-6 w-6 text-muted-foreground/50" />}
                />
              </span>
              <span className="min-w-0 flex-1">
                <span className="line-clamp-2 block text-xs font-semibold leading-5">{selected.name}</span>
                <span className="mt-1 block text-sm font-extrabold tabular-nums">
                  {formatPrice(selected.priceEgp, lang)}
                </span>
                <span className="mt-1 flex flex-wrap items-center gap-1 text-[10px]">
                  <span className="rounded-full bg-muted px-1.5 py-0.5 font-semibold text-muted-foreground">
                    {t(conditionKey(selected.condition))}
                  </span>
                  <span className="truncate text-muted-foreground">
                    {lang === 'ar' ? selected.sourceNameAr : selected.sourceName}
                  </span>
                  {city ? <span className="text-muted-foreground">· {city}</span> : null}
                </span>
                {chips.length > 0 ? (
                  <span className="mt-1.5 flex flex-wrap gap-1">
                    {chips.map((chip) => (
                      <span key={chip} className="rounded bg-primary/10 px-1.5 py-0.5 text-[10px] font-medium text-primary">
                        {chip}
                      </span>
                    ))}
                  </span>
                ) : null}
              </span>
            </button>
            <div className="mt-2.5 flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => openPicker(slot)}
                className="inline-flex h-8 flex-1 items-center justify-center rounded-lg border border-border bg-background text-[11px] font-semibold transition-colors hover:border-primary/40 hover:text-primary"
              >
                {t('builder.change')}
              </button>
              <button
                type="button"
                onClick={() => removePart(slot)}
                className="inline-flex h-8 flex-1 items-center justify-center rounded-lg border border-border bg-background text-[11px] font-semibold text-muted-foreground transition-colors hover:border-destructive/40 hover:text-destructive"
              >
                {t('builder.remove')}
              </button>
              <a
                href={selected.url}
                target="_blank"
                rel="noopener noreferrer nofollow"
                aria-label={t('listing.viewOriginal')}
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border bg-background text-muted-foreground transition-colors hover:border-primary/40 hover:text-primary"
              >
                <ExternalLinkIcon className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
        ) : (
          <div className="p-3">
            <button
              type="button"
              onClick={() => openPicker(slot)}
              className="flex min-h-[104px] w-full flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-border/70 text-muted-foreground transition-colors hover:border-primary/40 hover:text-primary"
            >
              <PlusIcon className="h-5 w-5" />
              <span className="text-xs font-semibold">{t('builder.choose')}</span>
              <span className="text-[10px]">
                {options[slot].length.toLocaleString('en-US')} {t('builder.offers')}
              </span>
            </button>
          </div>
        )}
      </div>
    );
  }

  return (
    <main className="container-page pb-24 pt-6 lg:pb-16">
      <section className="relative overflow-hidden rounded-3xl border border-border/70 bg-gradient-to-br from-primary/15 via-card to-card p-6 sm:p-8">
        <div className="absolute -end-12 -top-16 h-56 w-56 rounded-full bg-primary/15 blur-3xl" />
        <div className="absolute inset-0 bg-grid opacity-25 [mask-image:radial-gradient(ellipse_65%_85%_at_82%_0%,black,transparent)]" />
        <div className="relative grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px] lg:items-center">
          <div>
            <span className="chip border-primary/30 bg-primary/10 text-primary">
              <SparkIcon className="h-3.5 w-3.5" />
              {t('builder.title')}
            </span>
            <h1 className="mt-3 text-2xl font-extrabold tracking-tight sm:text-4xl">{t('builder.title')}</h1>
            <p className="mt-2 max-w-2xl text-sm leading-7 text-muted-foreground">{t('builder.subtitle')}</p>
            <p className="mt-1.5 text-xs leading-6 text-muted-foreground">{t('builder.presetHint')}</p>

            <div className="mt-5 flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-semibold text-muted-foreground">{t('builder.preset')}:</span>
              {presetSummaries.map((preset) => (
                <button
                  key={preset.kind}
                  type="button"
                  onClick={() => applyPreset(preset.kind)}
                  className="group inline-flex min-h-[44px] items-center gap-2 rounded-full border border-border bg-background/80 px-3.5 text-start text-foreground transition-colors hover:border-primary/40 hover:text-primary"
                >
                  <SparkIcon className="h-3.5 w-3.5 shrink-0 text-primary" />
                  <span className="flex flex-col leading-tight">
                    <span className="text-xs font-semibold">{t(preset.label)}</span>
                    <span className="text-[9px] font-medium tabular-nums text-muted-foreground group-hover:text-primary/70">
                      {preset.totalEgp > 0 ? formatPrice(preset.totalEgp, lang) : '—'}
                    </span>
                  </span>
                </button>
              ))}
              <span className="ms-auto hidden items-center gap-1 text-[11px] text-muted-foreground sm:flex">
                <CartIcon className="h-3.5 w-3.5 text-primary" />
                {selectedParts.length} {t('builder.selectedCount')}
              </span>
            </div>
          </div>

          <div className="hidden lg:block">
            <div className="rounded-2xl border border-border/70 bg-background/70 p-4 shadow-lg shadow-primary/5 backdrop-blur">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-xs font-bold">{t('builder.progress')}</h2>
                <span
                  className={cn(
                    'rounded-full border px-2 py-0.5 text-[9px] font-bold',
                    scoreClasses(assessment.score),
                  )}
                >
                  {scoreLabel}
                </span>
              </div>

              <div className="mt-4 flex items-center gap-4">
                <div className="relative h-[76px] w-[76px] shrink-0">
                  <svg viewBox="0 0 80 80" className="h-full w-full -rotate-90">
                    <circle cx="40" cy="40" r="32" fill="none" stroke="hsl(var(--border))" strokeWidth="7" />
                    {requiredPercent > 0 ? (
                      <circle
                        cx="40"
                        cy="40"
                        r="32"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="7"
                        strokeLinecap="round"
                        strokeDasharray={`${(requiredPercent / 100) * 201.1} 201.1`}
                        className={cn(
                          'transition-all duration-500',
                          assessment.score === 'incompatible'
                            ? 'text-destructive'
                            : assessment.score === 'warning'
                              ? 'text-amber-500'
                              : 'text-primary',
                        )}
                      />
                    ) : null}
                  </svg>
                  <span className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-lg font-extrabold leading-none tabular-nums">
                      {requiredSelected}
                      <span className="text-[11px] text-muted-foreground">/{REQUIRED_SLOTS.length}</span>
                    </span>
                    <span className="mt-1 text-[9px] font-semibold text-muted-foreground">{t('builder.required')}</span>
                  </span>
                </div>
                <div className="min-w-0">
                  <p className="text-[10px] font-semibold text-muted-foreground">{t('builder.total')}</p>
                  <p className="mt-0.5 text-lg font-extrabold tabular-nums">{formatPrice(assessment.totalEgp, lang)}</p>
                  <p className="mt-1 text-[10px] text-muted-foreground">
                    {selectedParts.length} / {BUILDER_SLOTS.length} {t('builder.summaryCount')}
                  </p>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-5 gap-1.5">
                {SLOT_ORDER.map((slot) => (
                  <span
                    key={slot}
                    title={t(`builder.slot.${slot}`)}
                    className={cn(
                      'inline-flex h-7 items-center justify-center rounded-md border transition-colors',
                      selection[slot]
                        ? 'border-primary/40 bg-primary/15 text-primary'
                        : 'border-border/60 bg-card/70 text-muted-foreground/40',
                    )}
                  >
                    <CategoryIcon category={SLOT_META[slot].category} className="h-3.5 w-3.5" />
                  </span>
                ))}
              </div>

              <div className="mt-3 flex items-center justify-between border-t border-border/60 pt-2.5 text-[10px]">
                <span className="text-muted-foreground">{t('builder.estimatedPower')}</span>
                <span className="font-bold tabular-nums">
                  {assessment.estimatedPower > 0 ? `${assessment.estimatedPower} W` : '—'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="mt-5 grid gap-5 lg:grid-cols-[1fr_340px]">
        <div className="min-w-0 space-y-6">
          {displayedGroups.map((group) => (
            <section key={group.key}>
              <div className="mb-3 flex items-center justify-between gap-2">
                <h2 className="text-sm font-extrabold tracking-tight">{t(group.key)}</h2>
                <span className="text-[11px] text-muted-foreground">
                  {group.slots.filter((slot) => selection[slot]).length}/{group.slots.length}
                </span>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">{group.slots.map((slot) => renderSlot(slot))}</div>
            </section>
          ))}

          <p className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-[11px] leading-5 text-amber-800 dark:text-amber-300">
            {t('builder.disclaimer')}
          </p>
        </div>

        <aside id="build-summary" className="min-w-0 scroll-mt-24 space-y-4 lg:sticky lg:top-24 lg:self-start">
          <div className="surface p-4">
            <div className="flex items-start justify-between gap-2">
              <h2 className="text-sm font-extrabold">{t('builder.summary')}</h2>
              <span className={cn('rounded-full border px-2.5 py-0.5 text-[10px] font-bold', scoreClasses(assessment.score))}>
                {scoreLabel}
              </span>
            </div>

            <div className="mt-3 flex items-end justify-between gap-2">
              <span className="text-xs text-muted-foreground">{t('builder.total')}</span>
              <span className="text-2xl font-extrabold tabular-nums">{formatPrice(assessment.totalEgp, lang)}</span>
            </div>

            <div className="mt-3">
              <label className="block text-[11px] font-semibold text-muted-foreground" htmlFor="builder-budget">
                {t('builder.budget')}
              </label>
              <input
                id="builder-budget"
                type="number"
                min={0}
                step={500}
                value={budget}
                onChange={(event) => setBudget(event.target.value)}
                placeholder={t('builder.budgetPlaceholder')}
                className="mt-1 h-10 w-full rounded-lg border border-border bg-background px-3 text-sm outline-none focus:border-primary/50 focus:ring-2 focus:ring-primary/10"
              />
              {budgetNumber > 0 ? (
                <div className="mt-2">
                  <div className="h-2 overflow-hidden rounded-full bg-muted">
                    <div
                      className={cn('h-full rounded-full transition-all', remaining !== null && remaining < 0 ? 'bg-destructive' : 'bg-primary')}
                      style={{ width: `${budgetPercent}%` }}
                    />
                  </div>
                  <div className="mt-1.5 flex items-center justify-between text-[10px]">
                    <span className="text-muted-foreground">
                      {t('builder.budgetProgress')}: {budgetPercent}%
                    </span>
                    <span className={cn('font-bold tabular-nums', remaining !== null && remaining < 0 ? 'text-destructive' : 'text-emerald-600 dark:text-emerald-400')}>
                      {remaining !== null && remaining < 0
                        ? `${t('builder.overBudget')}: ${formatPrice(Math.abs(remaining), lang)}`
                        : `${t('builder.remaining')}: ${formatPrice(remaining, lang)}`}
                    </span>
                  </div>
                </div>
              ) : (
                <p className="mt-1.5 text-[10px] text-muted-foreground">{t('builder.budgetNotSet')}</p>
              )}
            </div>

            <dl className="mt-3 grid grid-cols-2 gap-2">
              <div className="rounded-lg bg-muted/60 px-2.5 py-2">
                <dt className="text-[10px] text-muted-foreground">{t('builder.estimatedPower')}</dt>
                <dd className="mt-0.5 text-sm font-extrabold tabular-nums">
                  {assessment.estimatedPower > 0 ? `${assessment.estimatedPower} W` : '—'}
                </dd>
              </div>
              <div className="rounded-lg bg-muted/60 px-2.5 py-2">
                <dt className="text-[10px] text-muted-foreground">{t('builder.recommendedPsu')}</dt>
                <dd className="mt-0.5 text-sm font-extrabold tabular-nums">
                  {assessment.recommendedPsu > 0 ? `${assessment.recommendedPsu} W` : '—'}
                </dd>
              </div>
            </dl>

            {selectedParts.length > 0 ? (
              <div className="mt-2 flex flex-wrap gap-1.5 text-[10px]">
                <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 font-semibold text-emerald-700 dark:text-emerald-300">
                  {t('builder.totalNew')}: {formatPrice(totalNew, lang)}
                </span>
                <span className="rounded-full bg-sky-500/10 px-2 py-0.5 font-semibold text-sky-700 dark:text-sky-300">
                  {t('builder.totalUsed')}: {formatPrice(totalUsed, lang)}
                </span>
              </div>
            ) : null}

            <div className="mt-4">
              <h3 className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">{t('builder.compatibility')}</h3>
              <ul className="mt-2 space-y-1.5">
                {assessment.checks.map((check) => {
                  const label = t(`builder.checks.${check.id}`);
                  const statusLabel =
                    check.status === 'ok'
                      ? t('builder.compatible')
                      : check.status === 'warning'
                        ? t('builder.warning')
                        : check.status === 'error'
                          ? t('builder.incompatible')
                          : t('builder.unknown');
                  const statusClass =
                    check.status === 'ok'
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : check.status === 'warning'
                        ? 'text-amber-600 dark:text-amber-400'
                        : check.status === 'error'
                          ? 'text-destructive'
                          : 'text-muted-foreground';
                  const Icon = check.status === 'ok' ? CheckCircleIcon : check.status === 'unknown' ? InfoIcon : AlertIcon;
                  return (
                    <li key={check.id} className="rounded-lg border border-border/60 bg-background/50 px-2.5 py-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold">
                          <Icon className={cn('h-3.5 w-3.5', statusClass)} />
                          {label}
                        </span>
                        <span className={cn('text-[10px] font-bold', statusClass)}>{statusLabel}</span>
                      </div>
                      {check.messageKey ? (
                        <p className="mt-1 text-[10px] leading-4 text-muted-foreground">{t(check.messageKey)}</p>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            </div>

            {assessment.missing.length > 0 ? (
              <div className="mt-3 rounded-lg border border-amber-500/30 bg-amber-500/10 px-2.5 py-2 text-[10px] leading-5 text-amber-800 dark:text-amber-300">
                <p className="font-bold">{t('builder.missingRequired')}</p>
                <p className="mt-0.5">
                  {assessment.missing.map((slot) => t(`builder.slot.${slot}`)).join(' · ')}
                </p>
              </div>
            ) : null}

            <div className="mt-4 space-y-2">
              <label className="block text-[11px] font-semibold text-muted-foreground" htmlFor="builder-save-name">
                {t('builder.saveName')}
              </label>
              <input
                id="builder-save-name"
                value={saveName}
                onChange={(event) => setSaveName(event.target.value)}
                placeholder={t('builder.saveNamePlaceholder')}
                className="h-9 w-full rounded-lg border border-border bg-background px-2.5 text-xs outline-none focus:border-primary/50 focus:ring-2 focus:ring-primary/10"
              />
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={saveBuild}
                  className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-primary text-xs font-bold text-primary-foreground transition-colors hover:bg-primary/90"
                >
                  <SaveIcon className="h-3.5 w-3.5" />
                  {t('builder.save')}
                </button>
                <button
                  type="button"
                  onClick={shareBuild}
                  className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-border bg-background text-xs font-semibold transition-colors hover:border-primary/40 hover:text-primary"
                >
                  <ShareIcon className="h-3.5 w-3.5" />
                  {t('builder.share')}
                </button>
                <button
                  type="button"
                  onClick={copyBuyList}
                  className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-border bg-background text-xs font-semibold transition-colors hover:border-primary/40 hover:text-primary"
                >
                  <CopyIcon className="h-3.5 w-3.5" />
                  {t('builder.copyList')}
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-border bg-background text-xs font-semibold transition-colors hover:border-primary/40 hover:text-primary"
                >
                  {t('builder.print')}
                </button>
                <button
                  type="button"
                  onClick={clearBuild}
                  className="col-span-2 inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-border bg-background text-xs font-semibold text-muted-foreground transition-colors hover:border-destructive/40 hover:text-destructive"
                >
                  <TrashIcon className="h-3.5 w-3.5" />
                  {t('builder.clear')}
                </button>
              </div>
              <p className="text-[10px] leading-4 text-muted-foreground">{t('builder.printHint')}</p>
            </div>
          </div>

          <div className="surface p-4">
            <h2 className="text-sm font-extrabold">{t('builder.savedBuilds')}</h2>
            {savedBuilds.length === 0 ? (
              <p className="mt-2 text-[11px] leading-5 text-muted-foreground">{t('builder.noSaved')}</p>
            ) : (
              <ul className="mt-3 space-y-2">
                {savedBuilds.map((entry) => (
                  <li key={entry.id} className="rounded-lg border border-border/60 bg-background/50 p-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold">{entry.name}</p>
                        <p className="mt-0.5 text-[10px] text-muted-foreground">
                          {formatPrice(entry.totalEgp, lang)}
                          {entry.budget ? ` · ${t('builder.budget')}: ${formatPrice(entry.budget, lang)}` : ''}
                        </p>
                      </div>
                      <span className="shrink-0 text-[10px] text-muted-foreground">
                        {new Intl.DateTimeFormat(lang === 'ar' ? 'ar-EG' : 'en-GB', { dateStyle: 'short' }).format(
                          new Date(entry.createdAt),
                        )}
                      </span>
                    </div>
                    <div className="mt-2 flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => loadSaved(entry)}
                        className="inline-flex h-7 flex-1 items-center justify-center rounded-md bg-primary/10 text-[10px] font-semibold text-primary transition-colors hover:bg-primary/20"
                      >
                        {t('builder.load')}
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteSaved(entry.id)}
                        aria-label={t('builder.delete')}
                        className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-border text-muted-foreground transition-colors hover:border-destructive/40 hover:text-destructive"
                      >
                        <TrashIcon className="h-3 w-3" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="surface p-4">
            <h2 className="text-sm font-extrabold">{t('builder.buyList')}</h2>
            {selectedParts.length === 0 ? (
              <p className="mt-2 text-[11px] leading-5 text-muted-foreground">{t('builder.buyListEmpty')}</p>
            ) : (
              <ul className="mt-2 space-y-1.5">
                {selectedParts.map((part) => (
                  <li key={part.id} className="flex items-start justify-between gap-2 text-[11px]">
                    <span className="min-w-0">
                      <span className="block truncate font-medium">{part.name}</span>
                      <span className="block text-[10px] text-muted-foreground">
                        {t(`builder.slot.${part.slot}`)} · {lang === 'ar' ? part.sourceNameAr : part.sourceName}
                      </span>
                    </span>
                    <span className="shrink-0 font-bold tabular-nums">{formatPrice(part.priceEgp, lang)}</span>
                  </li>
                ))}
              </ul>
            )}
            {selectedParts.length > 0 ? (
              <div className="mt-2 flex items-center justify-between border-t border-border/60 pt-2 text-xs font-extrabold">
                <span>{t('builder.total')}</span>
                <span className="tabular-nums">{formatPrice(assessment.totalEgp, lang)}</span>
              </div>
            ) : null}
          </div>
        </aside>
      </div>

      {selectedParts.length > 0 ? (
        <div
          role="region"
          aria-label={t('builder.summary')}
          data-build-dock
          className="fixed inset-x-3 bottom-3 z-40 lg:hidden print:hidden"
        >
          <div className="mx-auto flex max-w-3xl items-center gap-2.5 rounded-2xl border border-border/80 bg-background p-3 shadow-2xl shadow-black/20 backdrop-blur">
            <div className="min-w-0 flex-1">
              <p className="text-[10px] text-muted-foreground">
                {selectedParts.length} {t('builder.selectedCount')}
              </p>
              <p className="text-lg font-extrabold leading-tight tabular-nums">
                {formatPrice(assessment.totalEgp, lang)}
              </p>
            </div>
            <span
              className={cn(
                'shrink-0 rounded-full border px-2 py-0.5 text-[9px] font-bold',
                scoreClasses(assessment.score),
              )}
            >
              {scoreLabel}
            </span>
            <a
              href="#build-summary"
              className="inline-flex h-10 shrink-0 items-center justify-center rounded-xl bg-primary px-3.5 text-xs font-bold text-primary-foreground transition-colors hover:bg-primary/90"
            >
              {t('builder.viewSummary')}
            </a>
          </div>
        </div>
      ) : null}

      {activeSlot ? (
        <div className="fixed inset-0 z-[70] print:hidden">
          <button
            type="button"
            aria-label={t('common.close')}
            onClick={() => setActiveSlot(null)}
            className="absolute inset-0 bg-background/70 backdrop-blur-sm"
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`${t('builder.pickerTitle')} — ${t(`builder.slot.${activeSlot}`)}`}
            className="absolute inset-y-0 end-0 flex w-full max-w-lg flex-col border-s border-border bg-card shadow-2xl"
          >
            <div className="flex items-start justify-between gap-2 border-b border-border/70 p-4">
              <div>
                <h2 className="text-sm font-extrabold">
                  {t('builder.pickerTitle')} — {t(`builder.slot.${activeSlot}`)}
                </h2>
                <p className="mt-0.5 text-[11px] text-muted-foreground">
                  {pickerOptions.length} {t('builder.offers')}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveSlot(null)}
                aria-label={t('common.close')}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border text-muted-foreground transition-colors hover:text-foreground"
              >
                <CloseIcon className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-2 border-b border-border/70 p-3">
              <div className="relative">
                <SearchIcon className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <input
                  value={pickerSearch}
                  onChange={(event) => setPickerSearch(event.target.value)}
                  placeholder={t('builder.searchPlaceholder')}
                  className="h-10 w-full rounded-lg border border-border bg-background ps-9 pe-3 text-xs outline-none focus:border-primary/50 focus:ring-2 focus:ring-primary/10"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={pickerCondition}
                  onChange={(event) => setPickerCondition(event.target.value)}
                  className="h-9 rounded-lg border border-border bg-background px-2 text-xs outline-none focus:border-primary/50"
                  aria-label={t('builder.filterCondition')}
                >
                  <option value="all">{t('builder.allConditions')}</option>
                  <option value="new">{t('conditions.new')}</option>
                  <option value="used">{t('conditions.used')}</option>
                  <option value="open-box">{t('conditions.openBox')}</option>
                </select>
                <select
                  value={pickerSort}
                  onChange={(event) => setPickerSort(event.target.value as 'price' | 'newest')}
                  className="h-9 rounded-lg border border-border bg-background px-2 text-xs outline-none focus:border-primary/50"
                  aria-label={t('results.sort')}
                >
                  <option value="price">{t('builder.sortPrice')}</option>
                  <option value="newest">{t('builder.sortNewest')}</option>
                </select>
              </div>
              <div className="flex items-center justify-between gap-2">
                <label className="inline-flex items-center gap-1.5 text-[11px] text-muted-foreground">
                  <input
                    type="checkbox"
                    checked={showIncompatible}
                    onChange={(event) => setShowIncompatible(event.target.checked)}
                    className="h-3.5 w-3.5 rounded border-border accent-[hsl(var(--primary))]"
                  />
                  {t('builder.showIncompatible')}
                </label>
                <span className="text-[10px] text-muted-foreground">
                  {showIncompatible ? t('builder.allParts') : t('builder.onlyCompatible')}
                </span>
              </div>
              {!showIncompatible ? (
                <p className="text-[10px] text-muted-foreground">{t('builder.incompatibleHidden')}</p>
              ) : null}
            </div>

            <div className="flex-1 overflow-y-auto p-3">
              {pickerOptions.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center gap-2 px-6 text-center">
                  <SearchIcon className="h-8 w-8 text-muted-foreground/50" />
                  <p className="text-xs font-semibold">{t('builder.noOptions')}</p>
                  <p className="text-[11px] leading-5 text-muted-foreground">
                    {showIncompatible ? t('builder.noOptions') : t('builder.noCompatible')}
                  </p>
                </div>
              ) : (
                <ul className="space-y-2">
                  {pickerOptions.map((part) => {
                    const fits = partFitsBuild(selection, activeSlot, part);
                    const isSelected = selection[activeSlot]?.id === part.id;
                    return (
                      <li key={part.id}>
                        <button
                          type="button"
                          onClick={() => choosePart(activeSlot, part)}
                          className={cn(
                            'w-full rounded-xl border p-2.5 text-start transition-colors',
                            isSelected
                              ? 'border-primary/60 bg-primary/5'
                              : fits
                                ? 'border-border/70 bg-background/60 hover:border-primary/40 hover:bg-accent/30'
                                : 'border-dashed border-destructive/40 bg-background/40 opacity-80 hover:border-destructive/60',
                          )}
                        >
                          <span className="flex items-start gap-2.5">
                            <span className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border/60 bg-muted/60">
                              <ExternalImage
                                src={part.imageUrl}
                                alt={part.name}
                                className="h-full w-full object-contain p-1"
                                fallback={<CategoryIcon category={part.category} className="h-5 w-5 text-muted-foreground/50" />}
                              />
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="line-clamp-2 block text-xs font-semibold leading-5">{part.name}</span>
                              <span className="mt-1 flex flex-wrap items-center gap-1.5 text-[10px]">
                                <span className="rounded-full bg-muted px-1.5 py-0.5 font-semibold text-muted-foreground">
                                  {t(conditionKey(part.condition))}
                                </span>
                                <span className="truncate text-muted-foreground">
                                  {lang === 'ar' ? part.sourceNameAr : part.sourceName}
                                </span>
                                {!fits ? (
                                  <span className="rounded-full bg-destructive/10 px-1.5 py-0.5 font-semibold text-destructive">
                                    {t('builder.incompatible')}
                                  </span>
                                ) : null}
                              </span>
                              {specChips(part).length > 0 ? (
                                <span className="mt-1 flex flex-wrap gap-1">
                                  {specChips(part).map((chip) => (
                                    <span key={chip} className="rounded bg-muted/70 px-1.5 py-0.5 text-[10px] text-muted-foreground">
                                      {chip}
                                    </span>
                                  ))}
                                </span>
                              ) : null}
                            </span>
                            <span className="shrink-0 text-end">
                              <span className="block text-sm font-extrabold tabular-nums">{formatPrice(part.priceEgp, lang)}</span>
                              {isSelected ? (
                                <span className="mt-0.5 inline-flex items-center gap-0.5 text-[10px] font-bold text-primary">
                                  <CheckCircleIcon className="h-3 w-3" />
                                  {t('builder.selected')}
                                </span>
                              ) : null}
                            </span>
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            <div className="border-t border-border/70 p-3">
              <p className="text-[10px] leading-4 text-muted-foreground">{t('builder.pickerHint')}</p>
            </div>
          </div>
        </div>
      ) : null}

      {notice ? (
        <div
          role="status"
          className={cn(
            'fixed bottom-4 left-1/2 z-[80] w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 rounded-xl border px-3 py-2 text-center text-xs font-semibold shadow-lg print:hidden',
            notice.tone === 'ok'
              ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
              : 'border-destructive/40 bg-destructive/10 text-destructive',
          )}
        >
          {t(notice.key)}
        </div>
      ) : null}

      <p className="mt-6 text-center text-[11px] text-muted-foreground">
        <Link href="/results" className="link-muted hover:text-primary">
          {t('builder.selectPrompt')}
        </Link>
      </p>
    </main>
  );
}
