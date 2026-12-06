import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'EgyHardware — PC parts search in Egypt',
    short_name: 'EgyHardware',
    description:
      'Arabic-first search and comparison for new and used PC hardware in Egypt, with EGP prices, a PC builder and compatibility checks.',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    background_color: '#0b1220',
    theme_color: '#059669',
    lang: 'ar',
    dir: 'rtl',
    categories: ['shopping', 'utilities', 'productivity'],
    icons: [
      {
        src: '/icon.svg',
        sizes: 'any',
        type: 'image/svg+xml',
        purpose: 'any',
      },
    ],
  };
}
