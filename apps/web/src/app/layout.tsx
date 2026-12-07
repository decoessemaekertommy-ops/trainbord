import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import { cssVars } from '@trainbord/tokens';
import './globals.css';

// Geist for the interface, Newsreader (optical sizes) for large headings. Both variable, served with the site.
const text = localFont({ src: '../fonts/geist-latin-wght-normal.woff2', variable: '--font-text', weight: '100 900', display: 'swap' });
const serif = localFont({ src: '../fonts/newsreader-latin-opsz-normal.woff2', variable: '--font-serif', weight: '200 800', display: 'swap' });

const BASE = process.env.NEXT_PUBLIC_BASE_PATH || '';

export const metadata: Metadata = {
  metadataBase: new URL('https://decoessemaekertommy-ops.github.io/trainbord/v2/'),
  title: { default: 'Trainbord — coaching software for trainers and athletes', template: '%s · Trainbord' },
  description:
    'Plan strength, running and hybrid training, log every set and split, and follow progress. A web app for coaches and a phone app for their athletes.',
  openGraph: { siteName: 'Trainbord', type: 'website' },
  manifest: `${BASE}/manifest.webmanifest`,
  icons: { icon: `${BASE}/icon-192.png`, apple: `${BASE}/apple-touch-icon.png` },
  appleWebApp: { capable: true, title: 'Trainbord', statusBarStyle: 'black-translucent' },
};

// viewport-fit=cover: in the phone app the page runs under the status bar; the safe-area insets keep content clear of it
export const viewport: Viewport = { themeColor: '#FAF9F6', viewportFit: 'cover' };

const themeCss = `:root{${cssVars('light')}}[data-theme=dark]{${cssVars('dark')}}`;

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="en" className={`${text.variable} ${serif.variable} h-full`}>
      <head>
        <style dangerouslySetInnerHTML={{ __html: themeCss }} />
      </head>
      <body className="min-h-full font-sans text-base">{children}</body>
    </html>
  );
}
