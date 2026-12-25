import type { MetadataRoute } from 'next';

export const dynamic = 'force-static';

const base = process.env.NEXT_PUBLIC_BASE_PATH;

const manifest = (): MetadataRoute.Manifest => ({
  name: 'Morse in Code',
  short_name: 'Morse',
  description:
    'Turn sentences into Morse code, learn to read it, and signal another phone.',
  id: `${base}/`,
  start_url: `${base}/`,
  scope: `${base}/`,
  display: 'standalone',
  theme_color: '#1a3fd4',
  background_color: '#ffcb05',
  icons: [
    { src: `${base}/icon-192.png`, sizes: '192x192', type: 'image/png' },
    { src: `${base}/icon-512.png`, sizes: '512x512', type: 'image/png' },
    {
      src: `${base}/icon-512.png`,
      sizes: '512x512',
      type: 'image/png',
      purpose: 'maskable',
    },
  ],
});

export default manifest;
