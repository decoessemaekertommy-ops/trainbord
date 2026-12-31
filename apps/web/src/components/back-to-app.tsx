'use client';
import { type From, OPEN_APP } from '@/lib/from-app';
import { useT } from '@/lib/i18n';

/** Back to the app from a page that a mail opened in the browser. Only the newer phone app can be opened with a button. */
export function BackToApp({ from }: { from: From | null }) {
  const tx = useT();
  if (from === '2') return <a href={OPEN_APP} className="btn btn-primary mt-8 min-h-12 w-full">{tx('Open the app')}</a>;
  return (
    <ol className="mt-6 list-decimal space-y-1 rounded-lg border border-line bg-surface py-4 pl-9 pr-4">
      <li>{tx('Go to your home screen.')}</li>
      <li>{tx('Tap the Trainbord icon.')}</li>
    </ol>
  );
}
