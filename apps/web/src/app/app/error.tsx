'use client';
// Something on an app page broke while showing it. The person sees what to do; the technical detail stays in the console.
import Link from 'next/link';
import { useEffect } from 'react';

export default function AppError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { console.error(error); }, [error]);
  return (
    <section role="alert" className="mx-auto max-w-[560px] py-12">
      <h1 className="text-[clamp(32px,4.5vw,44px)]">This page could not be shown</h1>
      <p className="mt-3 text-muted">Nothing you saved is lost. Try again; if it keeps happening, reload the app or go back to your home screen.</p>
      <div className="mt-6 flex flex-wrap gap-2">
        <button onClick={reset} className="btn btn-primary">Try again</button>
        <button onClick={() => location.reload()} className="btn btn-quiet">Reload the app</button>
        <Link href="/app" className="btn btn-quiet">Home</Link>
      </div>
    </section>
  );
}
