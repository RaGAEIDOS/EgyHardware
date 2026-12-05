export type MockCondition = 'new' | 'used' | 'open-box';

export interface MockListing {
  id: string;
  source: string;
  sourceType: 'store' | 'classified';
  url: string;
  title: string;
  category: string;
  brand?: string;
  model?: string;
  priceEgp: number | null;
  condition: MockCondition;
  city: string;
  thumbnailUrl?: string;
  firstSeen: string;
  lastSeen?: string;
  isActive?: boolean;
}

export interface MockProduct {
  id: string;
  name: string;
  category: string;
  brand?: string;
  model: string;
  minPrice: number | null;
  medianPrice: number | null;
  maxPrice: number | null;
  condition: string;
  history: Array<{ priceEgp: number; recordedAt: string }>;
}

export const mockProducts: MockProduct[] = [
  {
    id: 'nvidia-rtx-3060',
    name: 'RTX 3060 12GB',
    category: 'GPU',
    brand: 'NVIDIA',
    model: 'RTX 3060',
    minPrice: 5200,
    medianPrice: 6800,
    maxPrice: 7500,
    condition: 'new',
    history: [
      { priceEgp: 8200, recordedAt: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString() },
      { priceEgp: 7900, recordedAt: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000).toISOString() },
      { priceEgp: 7500, recordedAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString() },
      { priceEgp: 6800, recordedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString() },
    ],
  },
];

export const mockListings: MockListing[] = [
  {
    id: 'm1',
    source: 'B.TECH',
    sourceType: 'store',
    url: 'https://www.btech.com.eg/rtx-3060-12gb',
    title: 'RTX 3060 12GB Gaming Graphics Card',
    category: 'GPU',
    brand: 'NVIDIA',
    model: 'RTX 3060',
    priceEgp: 7500,
    condition: 'new',
    city: 'Cairo',
    thumbnailUrl: 'https://via.placeholder.com/400x300.png?text=RTX+3060',
    firstSeen: new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString(),
    lastSeen: new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString(),
    isActive: true,
  },
  {
    id: 'm2',
    source: 'Egypt Laptop',
    sourceType: 'store',
    url: 'https://www.egyptlaptop.com/laptop-i7-used',
    title: 'لاب توب i7 مستعمل للبيع — معلومات النظام',
    category: 'Laptop',
    model: 'i7',
    priceEgp: 18500,
    condition: 'used',
    city: 'Alexandria',
    thumbnailUrl: 'https://via.placeholder.com/400x300.png?text=Laptop',
    firstSeen: new Date(Date.now() - 7 * 60 * 60 * 1000).toISOString(),
    lastSeen: new Date(Date.now() - 7 * 60 * 60 * 1000).toISOString(),
    isActive: true,
  },
  {
    id: 'm3',
    source: 'Dubizzle Egypt',
    sourceType: 'classified',
    url: 'https://www.dubizzle.com.eg/used-monitor-27-inch',
    title: 'شاشة 27 inch 1440p معلومات عامة',
    category: 'Monitor',
    priceEgp: 9500,
    condition: 'used',
    city: 'Giza',
    thumbnailUrl: 'https://via.placeholder.com/400x300.png?text=Monitor',
    firstSeen: new Date(Date.now() - 12 * 60 * 60 * 1000).toISOString(),
    lastSeen: new Date(Date.now() - 12 * 60 * 60 * 1000).toISOString(),
    isActive: true,
  },
  {
    id: 'm4',
    source: 'Amazon.eg',
    sourceType: 'store',
    url: 'https://www.amazon.eg/ram-16gb-ddr4-3200',
    title: 'RAM 16GB DDR4 3200MHz Kit',
    category: 'RAM',
    brand: 'Corsair',
    model: 'DDR4 3200 16GB',
    priceEgp: 2400,
    condition: 'new',
    city: 'Cairo',
    thumbnailUrl: 'https://via.placeholder.com/400x300.png?text=RAM',
    firstSeen: new Date(Date.now() - 26 * 60 * 60 * 1000).toISOString(),
    lastSeen: new Date(Date.now() - 26 * 60 * 60 * 1000).toISOString(),
    isActive: true,
  },
  {
    id: 'm5',
    source: 'Sigma Computer',
    sourceType: 'store',
    url: 'https://www.sigma-computer.com/ryzen-5-5600',
    title: 'AMD Ryzen 5 5600 Processor',
    category: 'CPU',
    brand: 'AMD',
    model: 'Ryzen 5 5600',
    priceEgp: 6800,
    condition: 'new',
    city: 'Cairo',
    thumbnailUrl: 'https://via.placeholder.com/400x300.png?text=Ryzen',
    firstSeen: new Date(Date.now() - 50 * 60 * 60 * 1000).toISOString(),
    lastSeen: new Date(Date.now() - 50 * 60 * 60 * 1000).toISOString(),
    isActive: true,
  },
  {
    id: 'm6',
    source: 'Tradeline',
    sourceType: 'store',
    url: 'https://www.tradeline-eg.com/gpu-rtx-3050',
    title: 'كارت شاشة RTX 3050 8GB',
    category: 'GPU',
    brand: 'NVIDIA',
    model: 'RTX 3050',
    priceEgp: 5200,
    condition: 'new',
    city: 'Cairo',
    thumbnailUrl: 'https://via.placeholder.com/400x300.png?text=RTX+3050',
    firstSeen: new Date(Date.now() - 5 * 60 * 60 * 1000).toISOString(),
    lastSeen: new Date(Date.now() - 5 * 60 * 60 * 1000).toISOString(),
    isActive: true,
  },
];

export function getMockListingById(id: string): MockListing | undefined {
  return mockListings.find((listing) => listing.id === id);
}
