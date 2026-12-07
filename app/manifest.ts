import type { MetadataRoute } from 'next';

export const dynamic = 'force-static';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Free for Developers — Neural Map',
    short_name: 'free·for·dev',
    description: 'Explore 1,300+ free developer tiers from free-for.dev as a living 3D neural network.',
    start_url: '.',
    display: 'standalone',
    background_color: '#06070c',
    theme_color: '#06070c',
    icons: [
      { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}
