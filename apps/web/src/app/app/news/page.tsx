'use client';
import { useT } from '@/lib/i18n';
import { NewsFeed } from '@/components/news-feed';

export default function Page() {
  const tx = useT();
  return (
    <>
      <title>{`${tx('News')} · ${tx('Trainbord')}`}</title>
      <h1 className="text-[clamp(40px,5vw,56px)]">{tx('News')}</h1>
      <p className="mt-1 max-w-[62ch] text-muted">{tx('Running, cycling, strength, science and sport from Belgium and the Netherlands, fresh every day.')}</p>
      <div className="mt-6"><NewsFeed /></div>
    </>
  );
}
