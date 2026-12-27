import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import '@fontsource-variable/atkinson-hyperlegible-next';
import 'driver.js/dist/driver.css';
import { Header } from '@/components/header';
import { Offline } from '@/components/offline';
import { Tabs } from '@/components/tabs';
import { RECOVER } from '@/lib/recover';
import './globals.css';

const description =
  'Type a sentence and watch it turn into Morse code, then play it.';

export const metadata: Metadata = {
  metadataBase: new URL('https://shanerich5.github.io/morse-in-code/'),
  title: {
    default: 'Morse in Code: turn any sentence into Morse code',
    template: '%s - Morse in Code',
  },
  description,
  appleWebApp: { capable: true, title: 'Morse' },
  openGraph: { siteName: 'Morse in Code', description, type: 'website' },
};

export const viewport: Viewport = {
  themeColor: '#1a3fd4',
  viewportFit: 'cover',
};

const RootLayout = ({ children }: { children: ReactNode }) => (
  // The script below can mark the page as stuck before React takes over.
  <html lang="en" suppressHydrationWarning>
    <head>
      <script dangerouslySetInnerHTML={{ __html: RECOVER }} />
    </head>
    <body>
      <div className="flex min-h-dvh flex-col">
        <Header />
        <main className="flex flex-1 flex-col overflow-x-clip">{children}</main>
        <Tabs className="field-blue sticky bottom-0 z-10 flex pb-[env(safe-area-inset-bottom)] md:hidden" />
      </div>
      <Offline />
    </body>
  </html>
);

export default RootLayout;
