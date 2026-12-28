// Bella herself: a kettlebell with a face, drawn for Trainbord in its own black, champagne and cream. One drawing, several moods.
// `head` shows only the face, for the round button. She moves a little (a blink, one wave), and not at all for people who ask
// their device for less motion (see globals.css).
export type Mood = 'hello' | 'calm' | 'happy' | 'think' | 'unsure';

const GOLD = '#C9A66B', GOLD_DARK = '#A88549', BLACK = '#1B1A18', CREAM = '#F6F0E4';
const BODY = 'M60 45c23 0 41 17 41 39 0 14-6 26-15 34-1.500 1.300-3 2-5 2H39c-2 0-3.500-.7-5-2-9-8-15-20-15-34 0-22 18-39 41-39Z';
const arm = { stroke: GOLD, strokeWidth: 6, strokeLinecap: 'round' as const, fill: 'none' };

const EYES: Record<Mood, React.ReactNode> = {
  hello: <Eyes />, calm: <Eyes />, think: <Eyes dx={5} />, unsure: <Eyes dy={1} />,
  happy: <g stroke={CREAM} strokeWidth={4} strokeLinecap="round" fill="none"><path d="M43 88q5-7 10 0M67 88q5-7 10 0" /></g>,
};
const MOUTH: Record<Mood, string> = {
  hello: 'M51 97q9 9 18 0', calm: 'M53 99q7 5 14 0', happy: 'M49 96q11 14 22 0Z', think: 'M57 102h9', unsure: 'M54 102q6-4 12 0',
};
const ARMS: Record<Mood, React.ReactNode> = {
  hello: <><path d="M22 92q-10 4-10 15" {...arm} /><g className="bella-wave"><path d="M98 88q13-6 13-24" {...arm} /></g></>,
  calm: <><path d="M22 92q-10 4-10 15" {...arm} /><path d="M98 92q10 4 10 15" {...arm} /></>,
  happy: <><path d="M22 88q-13-6-13-24" {...arm} /><path d="M98 88q13-6 13-24" {...arm} /></>,
  think: <><path d="M22 92q-10 4-10 15" {...arm} /><path d="M98 97q12 8 2 13q-8 3-17-3" {...arm} /></>,
  unsure: <><path d="M22 94q-9 1-14-7" {...arm} /><path d="M98 94q9 1 14-7" {...arm} /></>,
};

function Eyes({ dx = 0, dy = 0 }: { dx?: number; dy?: number }) {
  return (
    <g className="bella-eyes" fill={CREAM}>
      <rect x={45 + dx} y={80 + dy} width={6.5} height={12.5} rx={3.25} /><rect x={68.5 + dx} y={80 + dy} width={6.5} height={12.5} rx={3.25} />
    </g>
  );
}

export function BellaFigure({ mood = 'calm', size = 96, head = false, className = '' }: { mood?: Mood; size?: number; head?: boolean; className?: string }) {
  return (
    <svg width={head ? size : size * 0.92} height={size} viewBox={head ? '5 12 110 110' : '2 8 116 126'} aria-hidden="true" className={`shrink-0 ${className}`}>
      {!head && ARMS[mood]}
      {!head && <path d="M46 120v7M74 120v7M41 128h9M70 128h9" stroke={GOLD} strokeWidth={6} strokeLinecap="round" fill="none" />}
      {/* the handle */}
      <path d="M39 58C30 30 40 19 60 19s30 11 21 39" fill="none" stroke={GOLD_DARK} strokeWidth={11} strokeLinecap="round" />
      <path d="M39 58C30 30 40 19 60 19s30 11 21 39" fill="none" stroke={GOLD} strokeWidth={8} strokeLinecap="round" />
      {/* the bell, flat at the bottom so it stands */}
      <path d={BODY} fill={BLACK} stroke={GOLD} strokeWidth={2} />
      {/* her headband */}
      <path d="M25.500 65Q60 77 94.500 65L97.800 73Q60 86 22.200 73Z" fill={GOLD} />
      <path d="M36 57c3-3 7-5 11-6" stroke={CREAM} strokeOpacity={0.25} strokeWidth={3.500} strokeLinecap="round" fill="none" />
      {EYES[mood]}
      <path d={MOUTH[mood]} stroke={CREAM} strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" fill={mood === 'happy' ? CREAM : 'none'} />
    </svg>
  );
}
