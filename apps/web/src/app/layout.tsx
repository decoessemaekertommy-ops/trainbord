import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import { cssVars } from '@trainbord/tokens';
import './globals.css';
import { FRAME_SCRIPT, THEME_SCRIPT } from '@/lib/theme';
import { UxHelpers } from '@/components/ux-helpers';
import { pageMeta } from '@/lib/seo';

// Geist for the interface, Newsreader (optical sizes) for large headings. Both variable, served with the site.
const text = localFont({ src: '../fonts/geist-latin-wght-normal.woff2', variable: '--font-text', weight: '100 900', display: 'swap' });
const serif = localFont({ src: '../fonts/newsreader-latin-opsz-normal.woff2', variable: '--font-serif', weight: '200 800', display: 'swap' });

const BASE = process.env.NEXT_PUBLIC_BASE_PATH || '';

const home = pageMeta({
  title: 'Trainbord — coaching software for trainers and athletes',
  description: 'Plan strength, running and hybrid training, log every set and split, and follow progress. A web app for coaches and a phone app for their athletes.',
});
export const metadata: Metadata = {
  ...home,
  metadataBase: new URL('https://trainbord.github.io/'),
  title: { default: 'Trainbord — coaching software for trainers and athletes', template: '%s · Trainbord' },
  manifest: `${BASE}/manifest.webmanifest`,
  // new file names when the logo changes: browsers keep a tab icon for months under its old name
  icons: { icon: { url: `${BASE}/tab-gold.png`, type: 'image/png', sizes: '96x96' }, apple: `${BASE}/touch-gold.png` },
  appleWebApp: { capable: true, title: 'Trainbord', statusBarStyle: 'black-translucent' },
};

// viewport-fit=cover: in the phone app the page runs under the status bar; the safe-area insets keep content clear of it
export const viewport: Viewport = { themeColor: '#FAF9F6', viewportFit: 'cover' };

const themeCss = `:root{${cssVars('light')}}[data-theme=dark]{${cssVars('dark')}}`;

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    // suppressHydrationWarning: the theme script sets data-theme on <html> before React takes over
    <html lang="en" className={`${text.variable} ${serif.variable} h-full`} suppressHydrationWarning>
      <head>
        <style dangerouslySetInnerHTML={{ __html: themeCss }} />
        <script dangerouslySetInnerHTML={{ __html: FRAME_SCRIPT + THEME_SCRIPT }} />
        <meta name="referrer" content="strict-origin-when-cross-origin" />
      </head>
      <body className="min-h-full font-sans text-base">
        {/* behind the clock and the battery of a phone app (light text): dark on every page. Zero height in a browser. */}
        <div aria-hidden className="pointer-events-none fixed inset-x-0 top-0 z-50 h-[env(safe-area-inset-top)] bg-[#111111] print:hidden" />
        {children}
        <UxHelpers />
      </body>
    </html>
  );
}
