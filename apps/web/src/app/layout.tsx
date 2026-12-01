import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import { cssVars } from '@trainbord/tokens';
import './globals.css';

const text = localFont({
  variable: '--font-text',
  src: [
    { path: '../fonts/barlow-latin-400-normal.woff2', weight: '400' },
    { path: '../fonts/barlow-latin-500-normal.woff2', weight: '500' },
    { path: '../fonts/barlow-latin-600-normal.woff2', weight: '600' },
    { path: '../fonts/barlow-latin-700-normal.woff2', weight: '700' },
  ],
});
const condensed = localFont({
  variable: '--font-condensed',
  src: [
    { path: '../fonts/barlow-condensed-latin-700-normal.woff2', weight: '700' },
    { path: '../fonts/barlow-condensed-latin-800-normal.woff2', weight: '800' },
  ],
});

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

export const viewport: Viewport = { themeColor: '#0D0F12' };

const themeCss = `:root{${cssVars('light')}}[data-theme=dark]{${cssVars('dark')}}`;

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="en" className={`${text.variable} ${condensed.variable} h-full`}>
      <head>
        <style dangerouslySetInnerHTML={{ __html: themeCss }} />
      </head>
      <body className="min-h-full font-sans text-base">{children}</body>
    </html>
  );
}
