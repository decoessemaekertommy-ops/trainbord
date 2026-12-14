import type { Metadata } from 'next';

// Link previews (WhatsApp, LinkedIn, X, Slack…): every public page gives its own title, description and address,
// with the shared Trainbord image. App pages sit behind a sign-in, so they share the site's preview.
export const SITE = 'https://decoessemaekertommy-ops.github.io/trainbord/v2';
const IMAGE = { url: `${SITE}/og.png`, width: 1200, height: 630, alt: 'Trainbord: coaching software for personal trainers and the athletes they train' };

export function pageMeta({ title, description, path = '/', noindex = false }: { title: string; description: string; path?: string; noindex?: boolean }): Metadata {
  const url = `${SITE}${path === '/' ? '/' : path.replace(/\/?$/, '/')}`;
  return {
    title, description,
    alternates: { canonical: url },
    openGraph: { type: 'website', siteName: 'Trainbord', locale: 'en_GB', title, description, url, images: [IMAGE] },
    twitter: { card: 'summary_large_image', title, description, images: [IMAGE.url] },
    ...(noindex ? { robots: { index: false, follow: false } } : {}),
  };
}
