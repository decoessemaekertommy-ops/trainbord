// The training aims as cards: the way into the generator, on the generator page and the coach's home.
// Lesson formats (spinning, Swiss Jump) are not aims and stay listed apart.
import { AIMS, type Aim } from '@trainbord/core/aims';
import { Activity, BicepsFlexed, Dumbbell, Flame, HeartPulse, type LucideIcon, Zap } from 'lucide-react';
import Link from 'next/link';
import { ModeIcon } from '@/components/modes';

const ICON: Record<Exclude<Aim, 'hyrox'>, LucideIcon> = { muscle: BicepsFlexed, fatloss: Flame, fitness: Activity, strength: Dumbbell, conditioning: HeartPulse, performance: Zap };

export function AimIcon({ aim, size = 40 }: { aim: Aim; size?: number }) {
  if (aim === 'hyrox') return <ModeIcon k="hyrox" size={size} />;
  const I = ICON[aim];
  return <I size={size * 0.75} strokeWidth={1.5} aria-hidden="true" className="shrink-0 text-ink" />;
}

export function AimCards({ compact }: { compact?: boolean }) {
  return (
    <ul className={`grid gap-3 ${compact ? 'grid-cols-2 lg:grid-cols-4' : 'sm:grid-cols-2 lg:grid-cols-3'}`}>
      {AIMS.map((a) => (
        <li key={a.k}>
          <Link href={`/app/generator?aim=${a.k}`} className={`flex h-full rounded-lg border border-line bg-surface p-5 transition-colors hover:border-ember ${compact ? 'min-h-[128px] flex-col justify-between gap-3' : 'gap-4'}`}>
            <span className="grid size-10 shrink-0 place-items-center"><AimIcon aim={a.k} /></span>
            <span><span className="block font-semibold sm:text-lg">{a.n}</span><span className={`mt-0.5 block text-sm text-muted ${compact ? 'max-sm:hidden' : ''}`}>{a.d}</span></span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
