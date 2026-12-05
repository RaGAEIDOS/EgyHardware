import { describe, expect, it } from 'vitest';
import {
  detectCondition,
  expandQuery,
  normalizeArabicDigits,
  normalizeCategory,
  normalizeCity,
  normalizeListing,
  normalizeQuery,
  parseModel,
  parsePrice,
} from '../src';

describe('normalizeArabicDigits', () => {
  it('converts Arabic-Indic digits to ASCII digits', () => {
    expect(normalizeArabicDigits('رام ٣٥٠٠')).toBe('رام 3500');
    expect(normalizeArabicDigits('RTX ٣٦٦٠')).toBe('RTX 3660');
  });
});

describe('parsePrice', () => {
  it.each([
    ['3500', 3500],
    ['3,500', 3500],
    ['3500 EGP', 3500],
    ['3,500 EGP', 3500],
    ['3500 ج.م', 3500],
    ['3500 جنيه', 3500],
    ['4.5 ألف', 4500],
    ['2 ألف', 2000],
    ['1 ألف', 1000],
    ['8 ألف', 8000],
    ['2k', 2000],
    ['1.5k', 1500],
    ['٣٥٠٠', 3500],
    ['٣٥٠٠ ج.م', 3500],
    ['12,000', 12000],
    ['7500', 7500],
    ['5,500', 5500],
    ['1,000', 1000],
    ['25,000', 25000],
    ['4.5k', 4500],
    ['7500 ج.م', 7500],
    [null, null],
    [undefined, null],
    ['', null],
    ['call for price', null],
    ['Call for Price', null],
    ['السعر عند الطلب', null],
    ['التسعير حسب الطلب', null],
    ['لا يوجد سعر', null],
    ['  3500  ', 3500],
  ])('parses price %s as %s EGP', (input, expected) => {
    expect(parsePrice(input as string | number | null | undefined)).toBe(expected);
  });
});

describe('detectCondition', () => {
  it('detects new / used / open-box conditions', () => {
    expect(detectCondition('RTX 3060 جديد')).toBe('new');
    expect(detectCondition('RTX 3060 مستعمل')).toBe('used');
    expect(detectCondition('لاب توب i7 مستعمل')).toBe('used');
    expect(detectCondition('AMD Ryzen 5 5600M جديد')).toBe('new');
    expect(detectCondition('i7 10th gen كسر زيرو')).toBe('open-box');
    expect(detectCondition('شاشة 27 inch مستعمل')).toBe('used');
    expect(detectCondition('لوحة الأم الجديدة')).toBe('new');
    expect(detectCondition('RTX 3060')).toBe('new');
    expect(detectCondition('RTX 3080 مستعمل للاستخدام')).toBe('used');
    expect(detectCondition('i5 10400F جديد')).toBe('new');
    expect(detectCondition('باور مستعمل')).toBe('used');
  });
});

describe('normalizeCategory', () => {
  it('normalizes Arabic and English categories', () => {
    expect(normalizeCategory('RTX 3060')).toBe('GPU');
    expect(normalizeCategory('كارت شاشة RTX 3060')).toBe('GPU');
    expect(normalizeCategory('كارت شاشة')).toBe('GPU');
    expect(normalizeCategory('GPU')).toBe('GPU');
    expect(normalizeCategory('رام 16 جيجا DDR4')).toBe('RAM');
    expect(normalizeCategory('RAM 32GB DDR4')).toBe('RAM');
    expect(normalizeCategory('هارد 1TB')).toBe('HDD');
    expect(normalizeCategory('SSD 500GB')).toBe('SSD');
    expect(normalizeCategory('SSD 1TB')).toBe('SSD');
    expect(normalizeCategory('معالج i7')).toBe('CPU');
    expect(normalizeCategory('معالج')).toBe('CPU');
    expect(normalizeCategory('باور 600W')).toBe('PSU');
    expect(normalizeCategory('ماذربورد')).toBe('Motherboard');
    expect(normalizeCategory('شاشة')).toBe('Monitor');
    expect(normalizeCategory('لاب توب')).toBe('Laptop');
    expect(normalizeCategory('لاب توب مستعمل')).toBe('Laptop');
    expect(normalizeCategory('prebuilt pc')).toBe('Prebuilt PC');
    expect(normalizeCategory('peripherals')).toBe('Peripherals');
    expect(normalizeCategory('cooling')).toBe('Cooling');
    expect(normalizeCategory('case')).toBe('Case');
    expect(normalizeCategory('ديسك صلب')).toBe('HDD');
  });
});

describe('parseModel', () => {
  it('extracts brand, model and specs from English titles', () => {
    const rtx3060 = parseModel('RTX 3060 12GB');
    expect(rtx3060.brand).toBe('NVIDIA');
    expect(rtx3060.model).toBe('RTX 3060');
    expect(rtx3060.capacityGb).toBe(12);

    const rtx3060Bare = parseModel('RTX 3060');
    expect(rtx3060Bare.brand).toBe('NVIDIA');
    expect(rtx3060Bare.model).toBe('RTX 3060');

    const amd = parseModel('AMD Ryzen 5 5600X');
    expect(amd.brand).toBe('AMD');
    expect(amd.model).toBe('Ryzen 5 5600X');
  });

  it('extracts RAM capacity and speed', () => {
    const ddr = parseModel('DDR4 3200 16GB');
    expect(ddr.brand).toBeNull();
    expect(ddr.capacityGb).toBe(16);
    expect(ddr.speedMhz).toBe(3200);
  });
});

describe('normalizeCity', () => {
  it('normalizes Arabic and English city names', () => {
    expect(normalizeCity('القاهرة')).toBe('Cairo');
    expect(normalizeCity('الإسكندرية')).toBe('Alexandria');
    expect(normalizeCity('Cairo')).toBe('Cairo');
    expect(normalizeCity('Alexandria')).toBe('Alexandria');
    expect(normalizeCity('الجيزة')).toBe('Giza');
    expect(normalizeCity('Hurghada')).toBe('Hurghada');
    expect(normalizeCity(null)).toBeNull();
  });
});

describe('query normalization / expansion', () => {
  it('normalizes and expands queries', () => {
    expect(normalizeQuery('  RTX   3060 ')).toBe('rtx 3060');
    const tokens = expandQuery('رام 16 جيجا DDR4');
    expect(tokens).toContain('رام');
    expect(tokens).toContain('RAM');
    expect(tokens).toContain('ddr4');
  });
});

describe('normalizeListing', () => {
  it('normalizes a raw Arabic listing into a structured listing', () => {
    const normalized = normalizeListing({
      sourceId: 'egy-laptop',
      externalId: '12345',
      url: 'https://www.egyptlaptop.com/item/12345',
      title: 'لاب توب i7 مستعمل',
      priceEgp: null,
      city: 'القاهرة',
    });

    expect(normalized.condition).toBe('used');
    expect(normalized.category).toBe('Laptop');
    expect(normalized.city).toBe('Cairo');
    expect(normalized.priceEgp).toBeNull();
  });
});
