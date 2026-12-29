// Training kinds of the generator, with the line icons from the original Trainbord home screen.
export const modes = [
  { k: 'program', n: 'Program generator', d: 'A gym program of 4 to 16 weeks: choose a goal, days, time and material.' },
  { k: 'run', n: 'Running generator', d: 'A plan of weeks, made to measure: goal, days, heart rate zones and paces.' },
  { k: 'tri', n: 'Triathlon generator', d: 'Swimming, cycling and running in one plan, from sprint to full distance.' },
  { k: 'hyroxplan', n: 'Hyrox generator', d: 'Weeks of running, strength and stations towards your race, with the right weights.' },
  { k: 'combo', n: 'Running + strength', d: 'Both in one plan, with rested legs for the runs that count.' },
  { k: 'bike', n: 'Cycling generator', d: 'A tour, more power, climbing or your health, outside or indoors.' },
  { k: 'swim', n: 'Swimming generator', d: 'Further, faster or with better technique, from 25 metres on.' },
  { k: 'mobility', n: 'Mobility generator', d: 'Short sessions at home to become more supple.' },
  { k: 'pt', n: 'Personal training', d: 'One client: their goal, material and injuries decide.' },
  { k: 'duo', n: 'Duo training', d: 'Two people together, who take turns and push each other.' },
  { k: 'groep', n: 'Group training', d: 'Stations, pairs, teams or all together, with explanation and a build-up.' },
  { k: 'hyrox', n: 'Hyrox workout', d: 'Running and the 8 race stations, with substitutes for any material.' },
  { k: 'run1', n: 'Running workout', d: 'Easy, threshold, intervals, hills, fartlek or run-walk.' },
  { k: 'combo1', n: 'Running and strength', d: 'In turns, or one after the other, in one workout.' },
  { k: 'bike1', n: 'Cycling workout', d: 'Endurance, threshold, climbing or recovery, outside or indoors.' },
  { k: 'swim1', n: 'Swimming workout', d: 'Technique, endurance or speed, for your pool and your distance.' },
  { k: 'brick', n: 'Brick workout', d: 'For triathlon: two sports straight after each other.' },
  { k: 'mob1', n: 'Mobility session', d: 'From 10 minutes: whole body, hips, ankles, shoulders and more.' },
  { k: 'spinning', n: 'Spinning', d: 'Indoor cycling with tracks, RPM, resistance and RPE.' },
  { k: 'swissjump', n: 'Swissjump', d: 'Mini-trampoline combinations on music.' },
  { k: 'boxing', n: 'Boxing', d: 'Boxfit rounds on pads, a bag or shadow, with the bell. No sparring.' },
  { k: 'finder', n: 'Exercise finder', d: 'Find exercises by muscle, goal, material and level.' },
] as const;
type Mode = (typeof modes)[number];
const only = (...k: Mode['k'][]) => k.map((x) => modes.find((m) => m.k === x)!);
/** The generator in groups: programs of several weeks, single workouts and group classes. */
export const MODE_GROUPS = [
  { t: 'Programs', d: 'Several weeks, with a build-up.', list: only('program', 'run', 'combo', 'hyroxplan', 'bike', 'swim', 'tri', 'mobility'), own: { k: 'ownplan', n: 'Build your own program', d: 'Choose the weeks and the days, put your own workouts on them and copy a week in one tap.' } },
  { t: 'Single workouts', d: 'Choose for whom, then what: strength and fitness, Hyrox, running, cycling, swimming or mobility.', list: only('pt', 'duo', 'groep'), own: { k: 'own', n: 'Build your own workout', d: 'Choose personal, duo or group, add your own exercises in blocks and run it with the timer.' } },
  { t: 'Group classes', d: 'On music or with the bell.', list: only('spinning', 'swissjump', 'boxing'), own: { k: 'ownclass', n: 'Build your own class', d: 'Your own tracks, combinations or rounds, or another class such as yoga or pilates, with the timer.' } },
];

/** Single workouts: first for whom, then what. */
export const WHO = [['pt', 'Personal'], ['duo', 'Duo'], ['groep', 'Group']] as const;
export const WHAT = [['gym', 'Strength and fitness'], ['hyrox', 'Hyrox'], ['run1', 'Running'], ['combo1', 'Running and strength'], ['bike1', 'Cycling'], ['swim1', 'Swimming'], ['brick', 'Brick workout'], ['mob1', 'Mobility']] as const;
export type Who = (typeof WHO)[number][0];

const paths: Record<string, React.ReactNode> = {
  program: <><rect x="7" y="10" width="34" height="31" rx="4" className="!fill-none" /><path d="M7 19h34M16 6v8M32 6v8" /><path d="M14 35v-4M21 35v-7M28 35v-9M35 35V24" className="!stroke-ember" /></>,
  pt: <><circle cx="24" cy="12" r="6" /><path d="M24 20v14M14 26l10-4 10 4M24 34l-7 10M24 34l7 10" /></>,
  duo: <><circle cx="15" cy="12" r="5" /><circle cx="33" cy="12" r="5" /><path d="M15 19v12M9 24l6-3 6 3M15 31l-5 9M15 31l5 9M33 19v12M27 24l6-3 6 3M33 31l-5 9M33 31l5 9" /></>,
  groep: <><circle cx="10" cy="14" r="4" /><circle cx="24" cy="11" r="4.5" /><circle cx="38" cy="14" r="4" /><path d="M10 20v10M24 17v12M38 20v10M10 30l-4 8M10 30l4 8M24 29l-5 10M24 29l5 10M38 30l-4 8M38 30l4 8" /></>,
  hyrox: <><circle cx="13" cy="11" r="4.5" /><path d="M15 16l9 8M24 24l-7 11M24 24l3 11M15 19l13 4M9 40h34" /><rect x="30" y="18" width="10" height="17" rx="1.5" className="!stroke-ember" /></>,
  run: <><circle cx="29" cy="9" r="4.5" /><path d="M27 16l-7 9 8 6-3 11M20 25l-3 9-8 3M25 18l-9-1-4 6M27 18l5 6 6-2" /><path d="M7 44h34" className="!stroke-ember" /></>,
  tri: <><path d="M5 14c3-3 6-3 9 0s6 3 9 0 6-3 9 0 6 3 9 0" className="!stroke-ember !fill-none" /><circle cx="13" cy="34" r="7" className="!fill-none" /><circle cx="35" cy="34" r="7" className="!fill-none" /><path d="M13 34l6-11h11l5 11M19 23l5 11h-11M24 34l6-11" className="!fill-none" /></>,
  spinning: <><circle cx="20" cy="10" r="4.5" /><path d="M20 16l6 9-8 3M26 25l6 2M14 22l6 6" /><circle cx="34" cy="36" r="7" className="!fill-none !stroke-ember" /><circle cx="16" cy="36" r="4" className="!fill-none !stroke-ember" /><path d="M16 36l10-12h8" /></>,
  swissjump: <><circle cx="24" cy="9" r="5" /><path d="M24 15v12M16 18l8 3 8-3M24 27l-6 7M24 27l6 7M8 40h32M12 40l-3 5M36 40l3 5" /></>,
  boxing: <><circle cx="20" cy="10" r="4.5" /><path d="M20 16v12M20 28l-6 12M20 28l6 12M20 20l8-2" /><rect x="28" y="13" width="9" height="9" rx="3.5" className="!stroke-ember" /><path d="M20 22l-7 3 3-7" /></>,
  own: <><path d="M12 36l18-18 6 6-18 18h-6z" /><path d="M27 21l6 6" /><path d="M34 10v8M30 14h8" className="!stroke-ember" /></>,
  swim: <><circle cx="33" cy="15" r="4.5" /><path d="M8 25l12-9 9 9" /><path d="M5 32c3-3 6-3 9 0s6 3 9 0 6-3 9 0 6 3 9 0M5 40c3-3 6-3 9 0s6 3 9 0 6-3 9 0 6 3 9 0" className="!stroke-ember !fill-none" /></>,
  mobility: <><circle cx="14" cy="14" r="4.5" /><path d="M15 20c2 6 1 10-1 15h26M17 22l17 9" /><path d="M6 41h36" className="!stroke-ember" /></>,
  finder: <><circle cx="21" cy="21" r="12" className="!fill-none !stroke-ember" /><path d="M30 30l10 10M15 21h12" /></>,
  calendar: <><rect x="7" y="10" width="34" height="31" rx="4" className="!fill-none" /><path d="M7 19h34M16 6v8M32 6v8" /><circle cx="17" cy="28" r="2" /><circle cx="24" cy="28" r="2" /><circle cx="31" cy="28" r="2" /><circle cx="17" cy="35" r="2" /></>,
  athletes: <><circle cx="18" cy="15" r="6" /><path d="M7 40c0-7 5-12 11-12s11 5 11 12" /><circle cx="34" cy="17" r="4.5" /><path d="M31 27c6 0 10 4 10 11" /></>,
  programs: <><rect x="9" y="7" width="30" height="35" rx="4" className="!fill-none" /><path d="M16 17h16M16 25h16M16 33h10" /></>,
  checkins: <><rect x="7" y="9" width="34" height="30" rx="4" className="!fill-none" /><path d="M14 31l7-8 6 5 8-10" /><circle cx="35" cy="18" r="2" /></>,
  nutrition: <><path d="M24 14c-6-6-16-2-16 8 0 10 8 20 12 20 2 0 3-1 4-1s2 1 4 1c4 0 12-10 12-20 0-10-10-14-16-8z" /><path d="M24 14c0-4 2-7 6-8" /></>,
  messages: <><path d="M8 12a4 4 0 0 1 4-4h24a4 4 0 0 1 4 4v16a4 4 0 0 1-4 4H20l-8 7v-7h0a4 4 0 0 1-4-4z" /></>,
};

export function ModeIcon({ k, size = 40 }: { k: string; size?: number }) {
  return (
    <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true"
      className="shrink-0 fill-none stroke-ink [stroke-linecap:round] [stroke-linejoin:round] [stroke-width:2]">
      {paths[({ hyroxplan: 'hyrox', ownplan: 'own', ownclass: 'own', combo: 'run', bike: 'spinning', run1: 'run', combo1: 'run', bike1: 'spinning', swim1: 'swim', brick: 'tri', mob1: 'mobility' } as Record<string, string>)[k] ?? k]}
    </svg>
  );
}
