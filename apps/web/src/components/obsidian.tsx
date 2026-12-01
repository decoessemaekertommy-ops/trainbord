'use client';
import Link from 'next/link';
import { useState } from 'react';
import { downloadMarkdown, sendToObsidian } from '@/lib/obsidian';

/** "Open in Obsidian" with a fallback download, for any note the page can build. */
export function ObsidianButton({ sub, title, build, small }: { sub: string; title: string; build: () => string | Promise<string>; small?: boolean }) {
  const [sent, setSent] = useState(false);
  const cls = `btn btn-quiet${small ? ' min-h-9 px-3 text-sm' : ''}`;
  return (
    <span className="inline-flex flex-wrap items-center gap-2 print:hidden">
      <button type="button" className={cls} onClick={async () => { await sendToObsidian(sub, title, await build()); setSent(true); }}>
        Open in Obsidian
      </button>
      {sent && (
        <span className="text-sm text-muted" role="status">
          Nothing opened?{' '}
          <button type="button" className="underline underline-offset-4" onClick={async () => downloadMarkdown(title, await build())}>Download the note</button>
          {' '}or check the <Link href="/app/settings#obsidian" className="underline underline-offset-4">vault name</Link>.
        </span>
      )}
    </span>
  );
}
