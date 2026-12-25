import type { Metadata } from 'next';
import { pageMeta } from '@/lib/seo';
import { NewsView } from './view';

export const metadata: Metadata = pageMeta({
  title: 'Fitness and sports news',
  description: 'Daily news about running, cycling, strength training, Hyrox, sports science, nutrition and recovery, from trusted sources.',
  path: '/news',
});

export default function NewsPage() { return <NewsView />; }
