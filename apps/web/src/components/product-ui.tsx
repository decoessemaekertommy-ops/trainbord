// Live HTML fragments of the product, used on the landing page. Names and numbers are example data.
import { Logo } from './logo';

const dot = { strength: 'bg-ember', run: 'bg-lane', hybrid: 'bg-turf' } as const;
type Kind = keyof typeof dot;

/** Coach web app: one athlete on the board. */
export function CoachFrame() {
  const nav = ['Today', 'Athletes', 'Programs', 'Calendar', 'Check-ins', 'Messages'];
  return (
    <div data-theme="dark" className="overflow-hidden rounded-lg border border-line bg-ground text-ink shadow-[0_30px_80px_-30px_rgba(13,15,18,.55)]">
      <div className="flex h-9 items-center gap-1.5 border-b border-line px-4" aria-hidden="true">
        <span className="size-2.5 rounded-full bg-line" /><span className="size-2.5 rounded-full bg-line" /><span className="size-2.5 rounded-full bg-line" />
      </div>
      <div className="grid grid-cols-[168px_1fr] max-md:grid-cols-1">
        <aside className="border-r border-line p-4 max-md:hidden">
          <Logo size={24} />
          <ul className="mt-6 space-y-1 text-sm">
            {nav.map((n) => (
              <li key={n} className={`rounded-sm px-2.5 py-1.5 ${n === 'Athletes' ? 'bg-raised text-ink' : 'text-muted'}`}>{n}</li>
            ))}
          </ul>
        </aside>
        <div className="p-5 sm:p-6">
          <div className="flex items-center gap-3">
            <span className="grid size-10 place-items-center rounded-full bg-raised font-semibold">LV</span>
            <div>
              <p className="font-semibold leading-tight">Lotte Verbeke</p>
              <p className="text-sm text-muted">Strength + half marathon · week 6 of 12</p>
            </div>
          </div>
          <div className="mt-6 grid grid-cols-3 gap-px overflow-hidden rounded-md bg-line">
            <Stat value="93.5" unit="kg" label="Bench e1RM" kind="strength" />
            <Stat value="24:59" label="5 km best" kind="run" />
            <Stat value="4/4" label="Sessions this week" kind="hybrid" />
          </div>
          <p className="mt-6 text-sm font-semibold">This week</p>
          <WeekLanes compact />
          <div className="mt-5 flex items-center justify-between gap-3 rounded-md bg-raised px-4 py-3 text-sm">
            <span><span className="font-semibold">Check-in received</span> <span className="text-muted">· energy 4/5, sleep 3/5</span></span>
            <span className="shrink-0 rounded-sm bg-ember px-2.5 py-1 font-medium text-surface">Review</span>
          </div>
        </div>
      </div>
    </div>
  );
}

function Stat({ value, unit, label, kind }: { value: string; unit?: string; label: string; kind: Kind }) {
  return (
    <div className="bg-surface p-4">
      <p className="figure text-[clamp(24px,2.6vw,36px)]">
        {value}
        {unit && <span className="ml-1 text-lg text-muted">{unit}</span>}
      </p>
      <p className="mt-2 flex items-center gap-1.5 text-xs text-muted sm:text-sm">
        <span className={`size-2 rounded-full ${dot[kind]}`} aria-hidden="true" />
        {label}
      </p>
    </div>
  );
}

const week: { d: string; s?: { kind: Kind; t: string; m: string; c: string } }[] = [
  { d: 'Mon', s: { kind: 'strength', t: 'Lower body', m: 'Squat 4×5', c: 'Squat' } },
  { d: 'Tue', s: { kind: 'run', t: 'Easy run', m: '8 km', c: '8 km' } },
  { d: 'Wed' },
  { d: 'Thu', s: { kind: 'hybrid', t: 'Hyrox stations', m: '45 min', c: 'Hyrox' } },
  { d: 'Fri', s: { kind: 'strength', t: 'Upper body', m: 'Bench 5×3', c: 'Bench' } },
  { d: 'Sat', s: { kind: 'run', t: 'Long run', m: '16 km', c: '16 km' } },
  { d: 'Sun' },
];

/** A training week as lanes: one colour per discipline. */
export function WeekLanes({ compact = false }: { compact?: boolean }) {
  return (
    <ol className={`mt-3 grid grid-cols-7 gap-1.5 ${compact ? 'text-[11px]' : 'text-sm'}`}>
      {week.map(({ d, s }) => (
        <li key={d} className="min-w-0">
          <p className="mb-1.5 text-muted">{d}</p>
          {s ? (
            <div className={`rounded-sm border-t-[3px] bg-raised ${compact ? 'p-1.5' : 'p-3'} ${s.kind === 'run' ? 'border-lane' : s.kind === 'hybrid' ? 'border-turf' : 'border-ember'}`}>
              {compact ? <p className="truncate font-semibold">{s.c}</p> : <>
                <p className="truncate font-semibold">{s.t}</p>
                <p className="truncate text-muted">{s.m}</p>
              </>}
            </div>
          ) : (
            <div className={`rounded-sm border border-dashed border-line ${compact ? 'h-[32px]' : 'h-[68px]'}`} aria-label="Rest day" />
          )}
        </li>
      ))}
    </ol>
  );
}

/** Athlete phone app: logging a strength session. */
export function PhoneLog() {
  const sets = [
    { kg: 100, reps: 5, done: true },
    { kg: 105, reps: 5, done: true },
    { kg: 110, reps: 5, done: true, pr: true },
    { kg: 110, reps: 5, done: false },
  ];
  return (
    <div data-theme="dark" className="mx-auto w-[300px] rounded-[44px] border-[10px] border-[#1d2026] bg-ground p-5 text-ink shadow-[0_30px_80px_-30px_rgba(13,15,18,.6)]">
      <p className="text-center text-xs text-muted">Lower body · 32:10</p>
      <h3 className="mt-5 text-[30px]">Back squat</h3>
      <p className="text-sm text-muted">4 × 5 · rest 2:30 · last time 105 kg</p>
      <ol className="mt-5 space-y-2">
        {sets.map((s, i) => (
          <li key={i} className={`flex items-center justify-between rounded-md px-4 py-3 ${s.done ? 'bg-raised' : 'border border-line'}`}>
            <span className="text-sm text-muted">Set {i + 1}</span>
            <span className="figure text-[26px]">{s.kg}<span className="mx-1 text-base text-muted">kg ×</span>{s.reps}</span>
            <span className={`grid size-7 place-items-center rounded-full text-sm ${s.done ? 'bg-ember text-surface' : 'border border-line text-transparent'}`} aria-label={s.done ? 'Done' : 'Not done'}>✓</span>
          </li>
        ))}
      </ol>
      <p className="mt-4 rounded-md bg-ember-soft px-4 py-3 text-sm text-ember-ink">
        <span className="font-semibold">New record:</span> estimated 1RM 128 kg
      </p>
      <span className="btn btn-primary mt-5 w-full">Log set 4</span>
    </div>
  );
}

/** Athlete controls what a coach sees. */
export function SharingCard() {
  const rows = [
    { name: 'Sam De Smet', role: 'Strength coach', on: true },
    { name: 'Nina Claes', role: 'Run coach', on: false },
  ];
  return (
    <div className="rounded-lg border border-line bg-raised p-6">
      <p className="font-semibold">Your coaches</p>
      <p className="mt-1 text-sm text-muted">Show the training you log on your own</p>
      <ul className="mt-5 divide-y divide-line">
        {rows.map((r) => (
          <li key={r.name} className="flex items-center justify-between py-3.5">
            <span><span className="block font-medium">{r.name}</span><span className="text-sm text-muted">{r.role}</span></span>
            <span role="switch" aria-checked={r.on} aria-label={`Share with ${r.name}`}
              className={`relative h-7 w-12 rounded-full transition-colors ${r.on ? 'bg-ember' : 'bg-line'}`}>
              <span className={`absolute top-1 size-5 rounded-full bg-white transition-transform ${r.on ? 'left-6' : 'left-1'}`} />
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
