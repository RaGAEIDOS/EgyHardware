import { describe, expect, it } from 'vitest';
import { assessOverprice } from './deal';

function peer(model: string, category: string, condition: string, priceEgp: number, id = `${model}-${condition}-${priceEgp}`, capacityGb: number | null = null) {
  return { id, model, category, condition, priceEgp, capacityGb };
}

describe('assessOverprice', () => {
  it('flags a used GT 1030 above the curated 1,400 EGP ceiling', () => {
    const peers = [
      peer('GT 1030', 'GPU', 'used', 1950, 'a'),
      peer('GT 1030', 'GPU', 'used', 1950, 'b'),
      peer('GT 1030', 'GPU', 'used', 3750, 'c'),
    ];
    const listing = { id: 'target', model: 'GT 1030', category: 'GPU', condition: 'used', priceEgp: 2200 };
    const result = assessOverprice(listing, peers);
    expect(result.fairMaxEgp).toBe(1400);
    expect(result.verdict).toBe('overpriced');
  });

  it('marks a GT 1030 at 3,750 EGP as extreme', () => {
    const peers = [
      peer('GT 1030', 'GPU', 'used', 1950, 'a'),
      peer('GT 1030', 'GPU', 'used', 1950, 'b'),
      peer('GT 1030', 'GPU', 'used', 2200, 'c'),
    ];
    const listing = { id: 'target', model: 'GT 1030', category: 'GPU', condition: 'used', priceEgp: 3750 };
    expect(assessOverprice(listing, peers).verdict).toBe('overpriced-extreme');
  });

  it('keeps a GT 1030 at 1,300 EGP unflagged', () => {
    const peers = [peer('GT 1030', 'GPU', 'used', 1950, 'a')];
    const listing = { id: 'target', model: 'GT 1030', category: 'GPU', condition: 'used', priceEgp: 1300 };
    const result = assessOverprice(listing, peers);
    expect(result.fairMaxEgp).toBe(1400);
    expect(result.verdict).toBeNull();
  });

  it('flags a used RTX 3060 priced far above new offers', () => {
    const peers = [
      peer('RTX 3060', 'GPU', 'new', 19499),
      peer('RTX 3060', 'GPU', 'new', 19999),
      peer('RTX 3060', 'GPU', 'new', 20499),
      peer('RTX 3060', 'GPU', 'new', 20800),
      peer('RTX 3060', 'GPU', 'new', 26000),
      peer('RTX 3060', 'GPU', 'used', 16999),
      peer('RTX 3060', 'GPU', 'used', 19499),
      peer('RTX 3060', 'GPU', 'used', 23499),
    ];
    const listing = { id: 'target', model: 'RTX 3060', category: 'GPU', condition: 'used', priceEgp: 52000 };
    expect(assessOverprice(listing, peers).verdict).toBe('overpriced-extreme');
  });

  it('flags extreme new-GPU pricing above the peer p75', () => {
    const peers = [
      peer('RTX 3050', 'GPU', 'new', 10999),
      peer('RTX 3050', 'GPU', 'new', 12000),
      peer('RTX 3050', 'GPU', 'new', 16500),
      peer('RTX 3050', 'GPU', 'new', 19500),
    ];
    const listing = { id: 'target', model: 'RTX 3050', category: 'GPU', condition: 'new', priceEgp: 58000 };
    expect(assessOverprice(listing, peers).verdict).toBe('overpriced-extreme');
    const fair = { ...listing, id: 'fair', priceEgp: 15000 };
    expect(assessOverprice(fair, peers).verdict).toBeNull();
  });

  it('ignores laptops and coarse group keys', () => {
    const peers = [peer('HP ELITEBOOK 840', 'Laptop', 'used', 8000), peer('HP ELITEBOOK 840', 'Laptop', 'used', 9000)];
    const laptop = { id: 't1', model: 'HP ELITEBOOK 840', category: 'Laptop', condition: 'used', priceEgp: 30000 };
    expect(assessOverprice(laptop, peers).verdict).toBeNull();

    const ramPeers = [peer('DDR3', 'RAM', 'used', 300), peer('DDR3', 'RAM', 'used', 500), peer('DDR3', 'RAM', 'used', 600)];
    const ram = { id: 't2', model: 'DDR3', category: 'RAM', condition: 'used', priceEgp: 4999 };
    expect(assessOverprice(ram, ramPeers).verdict).toBeNull();
  });

  it('skips laptops and full systems mislabeled as a GPU', () => {
    const peers = [
      peer('RTX 3050', 'GPU', 'new', 12000),
      peer('RTX 3050', 'GPU', 'new', 13000),
      peer('RTX 3050', 'GPU', 'new', 14000),
    ];
    const laptop = {
      id: 'laptop',
      title: 'MSI Cyborg 15 A13UC – Core i7, RTX 3050 4GB, 16GB RAM',
      model: 'RTX 3050',
      category: 'GPU',
      condition: 'new',
      priceEgp: 58000,
    };
    expect(assessOverprice(laptop, peers).verdict).toBeNull();

    const setup = {
      id: 'setup',
      title: 'سيت أب ألعاب كامل Gaming Setup (شاشة شاومي 100Hz + i3-10100 + GTX 960)',
      model: 'GTX 960',
      category: 'GPU',
      condition: 'used',
      priceEgp: 16000,
    };
    expect(assessOverprice(setup, []).verdict).toBeNull();

    const tower = {
      id: 'tower',
      title: 'HP Z440 Tower | Xeon E5-2680 – RX 580 – رام 16 – هارد 1TB',
      model: 'RX 580',
      category: 'GPU',
      condition: 'new',
      priceEgp: 15000,
    };
    expect(assessOverprice(tower, []).verdict).toBeNull();
  });

  it('checks RAM only when the model key includes capacity', () => {
    const peers = [
      peer('DDR4 8GB 3200MHz', 'RAM', 'used', 2200),
      peer('DDR4 8GB 3200MHz', 'RAM', 'used', 2500),
      peer('DDR4 8GB 3200MHz', 'RAM', 'used', 2750),
    ];
    const listing = { id: 't', model: 'DDR4 8GB 3200MHz', category: 'RAM', condition: 'used', priceEgp: 3600 };
    const result = assessOverprice(listing, peers);
    expect(result.fairMaxEgp).toBe(2500);
    expect(result.verdict).toBe('overpriced');
  });

  it('compares GPUs only within the same VRAM tier', () => {
    const peers = [
      peer('RTX 5060 TI', 'GPU', 'new', 31500, 'a', 8),
      peer('RTX 5060 TI', 'GPU', 'new', 32500, 'b', 8),
      peer('RTX 5060 TI', 'GPU', 'new', 33000, 'c', 8),
      peer('RTX 5060 TI', 'GPU', 'new', 42500, 'd', 16),
      peer('RTX 5060 TI', 'GPU', 'new', 43000, 'e', 16),
      peer('RTX 5060 TI', 'GPU', 'new', 43500, 'f', 16),
      peer('RTX 5060 TI', 'GPU', 'new', 44500, 'g', 16),
    ];
    const listing = { id: 'target', model: 'RTX 5060 TI', category: 'GPU', condition: 'new', priceEgp: 46999, capacityGb: 16 };
    const result = assessOverprice(listing, peers);
    expect(result.fairMaxEgp).toBe(43500);
    expect(result.verdict).toBeNull();
  });

  it('allows a warranty premium for new stock above the used ceiling', () => {
    const newGt710 = { id: 'n1', model: 'GT 710', category: 'GPU', condition: 'new', priceEgp: 3300 };
    const result = assessOverprice(newGt710, []);
    expect(result.fairMaxEgp).toBe(1170);
    expect(result.verdict).toBe('overpriced-extreme');

    const newRx570 = { id: 'n2', model: 'RX 570', category: 'GPU', condition: 'new', priceEgp: 5999 };
    expect(assessOverprice(newRx570, []).verdict).toBeNull();
  });

  it('requires a minimum absolute excess before flagging', () => {
    const peers: ReturnType<typeof peer>[] = [];
    const listing = { id: 't', model: 'GT 710', category: 'GPU', condition: 'used', priceEgp: 1190 };
    const result = assessOverprice(listing, peers);
    expect(result.fairMaxEgp).toBe(900);
    expect(result.verdict).toBeNull();
  });

  it('returns nulls when there is not enough evidence', () => {
    const peers = [peer('RTX 9999', 'GPU', 'used', 50000), peer('RTX 9999', 'GPU', 'used', 51000)];
    const listing = { id: 't', model: 'RTX 9999', category: 'GPU', condition: 'used', priceEgp: 90000 };
    expect(assessOverprice(listing, peers)).toEqual({ verdict: null, ratio: null, fairMaxEgp: null });
  });
});
