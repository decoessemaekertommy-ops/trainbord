'use client';
// The first question for someone new: with a coach, on their own, or as a trainer. Three ways to use one app; the answer
// decides which account is made and what the app shows first.
import { allFree } from '@/lib/free';
import Link from 'next/link';
import { useT } from '@/lib/i18n';

export type Kind = 'client' | 'athlete' | 'trainer';
export const KINDS: { k: Kind; title: string; text: string; href: string }[] = [
  { k: 'client', title: 'I train with a coach', text: 'Your coach makes your program and follows you up. You need their code or link.', href: '/join' },
  { k: 'athlete', title: 'I train on my own', text: allFree() ? 'Choose a ready-made program that fits you. All weeks are free until 28 February 2027.' : 'Choose a ready-made program that fits you. Week 1 is free.', href: '/login?mode=signup&as=athlete' },
  { k: 'trainer', title: 'I am a trainer', text: 'Plan training, build programs and follow your clients.', href: '/login?mode=signup&as=trainer' },
];

/** onPick: stay on the page (the sign-up form); without it every choice is a link. */
export function StartChoice({ onPick, className = '' }: { onPick?: (k: Kind) => void; className?: string }) {
  const tx = useT();
  const box = 'flex w-full items-center justify-between gap-4 rounded-lg border border-line bg-surface px-5 py-4 text-left transition-colors hover:border-ink';
  return (
    <ul className={`grid gap-3 ${className}`}>
      {KINDS.map(({ k, title, text, href }) => {
        const inner = <><span className="min-w-0"><span className="block font-display text-[24px] leading-tight">{tx(title)}</span><span className="mt-1 block text-[15px] text-muted">{tx(text)}</span></span><span aria-hidden="true" className="text-xl text-muted">›</span></>;
        return <li key={k}>{onPick && k !== 'client' ? <button type="button" onClick={() => onPick(k)} className={box}>{inner}</button> : <Link href={href} className={box}>{inner}</Link>}</li>;
      })}
    </ul>
  );
}
