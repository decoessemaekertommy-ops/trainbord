'use client';
import { NewsFeed } from '@/components/news-feed';

export default function Page() {
  return (
    <>
      <title>News · Trainbord</title>
      <h1 className="text-[clamp(40px,5vw,56px)]">News</h1>
      <p className="mt-1 max-w-[62ch] text-muted">Running, cycling, strength, science and sport from Belgium and the Netherlands, fresh every day.</p>
      <div className="mt-6"><NewsFeed /></div>
    </>
  );
}
