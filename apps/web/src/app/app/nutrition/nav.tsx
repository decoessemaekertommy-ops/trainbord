'use client';
import { useT } from '@/lib/i18n';
import Link from 'next/link';

export function NutritionNav({ current }: { current: 'diary' | 'recipes' | 'water' | 'goals' | 'stats' }) {
  const tx = useT();
  const links = [['diary', '/app/nutrition', 'Diary'], ['recipes', '/app/nutrition/recipes', 'Recipes'], ['water', '/app/nutrition/water', 'Water'], ['stats', '/app/nutrition/stats', 'Statistics'], ['goals', '/app/nutrition/goals', 'Goals']];
  return (
    <nav aria-label={tx('Nutrition')} className="mt-4 inline-flex max-w-full overflow-x-auto rounded-md border border-line p-1">
      {links.map(([k, href, l]) => (
        <Link key={k} href={href} aria-current={current === k ? 'page' : undefined}
          className="min-h-9 whitespace-nowrap rounded px-2 py-1.5 text-[13px] sm:px-4 sm:text-sm text-muted aria-[current=page]:bg-raised aria-[current=page]:font-semibold aria-[current=page]:text-ink">{tx(l)}</Link>
      ))}
    </nav>
  );
}
