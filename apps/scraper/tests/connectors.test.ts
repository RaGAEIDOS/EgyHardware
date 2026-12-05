import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { parseAmazonSearchResults } from '../src/connectors/amazon-eg';
import { parseBtechSearchResults } from '../src/connectors/btech';
import { parseEgyptLaptopResults } from '../src/connectors/egypt-laptop';
import { parseSigmaComputerResults } from '../src/connectors/sigma-computer';

const fixturePath = (name: string) => path.resolve(process.cwd(), 'tests', 'fixtures', name);

describe('amazon-eg connector', () => {
  it('parses amazon.eg search fixtures into raw listings', () => {
    const html = readFileSync(fixturePath('amazon-eg-search.html'), 'utf8');
    const listings = parseAmazonSearchResults(html, 'https://www.amazon.eg/s?k=rtx');
    expect(listings).toHaveLength(2);
    expect(listings[0].title).toContain('RTX 3060');
    expect(listings[0].priceEgp).toBe(7500);
    expect(listings[0].condition).toBe('new');
    expect(listings[0].category).toBe('GPU');
    expect(listings[0].city).toBe('Cairo');
    expect(listings[1].condition).toBe('used');
  });
});

describe('btech connector', () => {
  it('parses btech fixtures into raw listings', () => {
    const html = readFileSync(fixturePath('btech-search.html'), 'utf8');
    const listings = parseBtechSearchResults(html, 'https://btech.com.eg/en/search?q=ryzen');
    expect(listings).toHaveLength(2);
    expect(listings[0].title).toContain('Ryzen 5 5600');
    expect(listings[0].priceEgp).toBe(6800);
    expect(listings[0].category).toBe('CPU');
    expect(listings[0].city).toBe('Giza');
  });
});

describe('sigma-computer connector', () => {
  it('parses sigma computer fixtures into raw listings', () => {
    const html = readFileSync(fixturePath('sigma-computer-search.html'), 'utf8');
    const listings = parseSigmaComputerResults(html, 'https://www.sigma-computer.com/en/search?q=rtx');
    expect(listings).toHaveLength(2);
    expect(listings[0].title).toContain('RTX 3060');
    expect(listings[0].priceEgp).toBe(7450);
    expect(listings[0].category).toBe('GPU');
    expect(listings[0].city).toBe('Cairo');
  });
});

describe('egypt-laptop connector', () => {
  it('parses egypt laptop fixtures into raw listings', () => {
    const html = readFileSync(fixturePath('egypt-laptop-search.html'), 'utf8');
    const listings = parseEgyptLaptopResults(html, 'https://www.egyptlaptop.com/search?q=laptop');
    expect(listings).toHaveLength(2);
    expect(listings[0].title).toContain('لاب توب');
    expect(listings[0].priceEgp).toBe(14000);
    expect(listings[0].condition).toBe('used');
    expect(listings[0].category).toBe('Laptop');
    expect(listings[0].city).toBe('Cairo');
    expect(listings[1].category).toBe('RAM');
  });
});
