'use client';
// Bella herself: a kettlebell with a face, drawn for Trainbord in its own black, champagne and cream. One drawing, several moods.
// `head` shows only the face, for the round button. She moves a little (a blink, one wave), and not at all for people who ask
// their device for less motion (see globals.css).
import { type BellaLook, faceOn } from '@trainbord/core/bella-look';
import { useBellaLook } from '@/lib/bella-look';

export type Mood = 'hello' | 'calm' | 'happy' | 'think' | 'unsure' | 'sleep';

// the champagne follows the colour of the company, or the one somebody picked
export const BELLA_MAIN = 'var(--bella,#C9A66B)', BELLA_EDGE = 'var(--bella-edge,#A88549)';
const BLACK = '#1B1A18', CREAM = '#F6F0E4';
const BODY = 'M60 45c23 0 41 17 41 39 0 14-6 26-15 34-1.5 1.3-3 2-5 2H39c-2 0-3.5-.7-5-2-9-8-15-20-15-34 0-22 18-39 41-39Z';
const EYES: Record<Mood, React.ReactNode> = {
  hello: <Eyes />, calm: <Eyes />, think: <Eyes dx={5} />, unsure: <Eyes dy={1} />,
  sleep: <g stroke="currentColor" strokeWidth={4} strokeLinecap="round" fill="none"><path d="M43 86q5 5 10 0M67 86q5 5 10 0" /></g>,
  happy: <g stroke="currentColor" strokeWidth={4} strokeLinecap="round" fill="none"><path d="M43 88q5-7 10 0M67 88q5-7 10 0" /></g>,
};
const Z = 'M0 0h7l-7 8h7';
const MOUTH: Record<Mood, string> = {
  hello: 'M51 96.5q9 8 18 0', calm: 'M53 99q7 5 14 0', happy: 'M50 96q10 12 20 0Z', think: 'M57 101h9', unsure: 'M54 102q6-4 12 0', sleep: 'M56 99q4 3 8 0',
};
// per mood: the two arms, and where the upper arm sits (the muscle that shows once she is stronger)
const ARMS: Record<Mood, { l: string; r: string; lm: [number, number]; rm: [number, number] }> = {
  hello: { l: 'M22 92q-10 4-10 15', r: 'M98 88q13-6 13-24', lm: [15, 96], rm: [106.5, 81] },
  calm: { l: 'M22 92q-10 4-10 15', r: 'M98 92q10 4 10 15', lm: [15, 96], rm: [105, 96] },
  happy: { l: 'M22 88q-13-6-13-24', r: 'M98 88q13-6 13-24', lm: [13.5, 81], rm: [106.5, 81] },
  think: { l: 'M22 92q-10 4-10 15', r: 'M98 97q12 8 2 13q-8 3-17-3', lm: [15, 96], rm: [103, 101] },
  unsure: { l: 'M22 94q-9 1-14-7', r: 'M98 94q9 1 14-7', lm: [15, 93], rm: [105, 93] },
  sleep: { l: 'M22 94q-9 5-8 17', r: 'M98 94q9 5 8 17', lm: [15.5, 98], rm: [104.5, 98] },
};
const WRIST: Record<Mood, [[number, number], [number, number]]> = {
  hello: [[12.5, 102], [110.5, 69]], calm: [[12.5, 102], [107.5, 102]], happy: [[9.5, 69], [110.5, 69]], think: [[12.5, 102], [92, 110]], unsure: [[10.5, 90], [109.5, 90]], sleep: [[14, 106], [106, 106]],
};

/** A colour a bit darker, for the edges. */
const darker = (h: string) => `#${[1, 3, 5].map((i) => Math.round(parseInt(h.slice(i, i + 2), 16) * 0.8).toString(16).padStart(2, '0')).join('')}`;

function Eyes({ dx = 0, dy = 0 }: { dx?: number; dy?: number }) {
  return (
    <g className="bella-eyes" fill="currentColor">
      <rect x={45 + dx} y={80 + dy} width={6.5} height={12.5} rx={3.25} /><rect x={68.5 + dx} y={80 + dy} width={6.5} height={12.5} rx={3.25} />
    </g>
  );
}

function Hat({ kind, fill, edge }: { kind: 'cap' | 'beanie'; fill: string; edge: string }) {
  return kind === 'cap'
    ? <g><path d="M22.5 74C20 34 100 34 97.5 74Q60 62 22.5 74Z" fill={fill} stroke={edge} strokeWidth={1.6} /><path d="M60 66C80 65 98 68 113 77Q116 80 111 80.500Q86 73 58 73Q30 73 24 76.500L22.5 73Q40 66 60 66Z" fill={edge} /></g>
    : <g><path d="M24 70C20 30 100 30 96 70Z" fill={fill} stroke={edge} strokeWidth={1.6} /><path d="M44 43Q41 54 42 66M60 40V66M76 43Q79 54 78 66" stroke={edge} strokeWidth={1.8} fill="none" /><path d="M21.5 65Q60 76 98.5 65Q101 66 100 74Q60 87 20 74Q19 66 21.5 65Z" fill={edge} /></g>;
}
/** In front of her eyes, in the colour of her face. */
function Wear({ kind }: { kind: 'lashes' | 'glasses' | 'shades' }) {
  if (kind === 'lashes') return <path d="M44 82l-4-3M44.5 79l-3-4M76 82l4-3M75.5 79l3-4" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" />;
  const f = kind === 'shades' ? BLACK : 'none';
  return <g stroke="currentColor" strokeWidth={2.2} fill={f}><rect x={37} y={78} width={21} height={16} rx={7} /><rect x={62} y={78} width={21} height={16} rx={7} /><path d="M58 85h4M37 84l-10-2M83 84l10-2" fill="none" />
    {kind === 'shades' && <path d="M43 83l4-2.500M68 83l4-2.5" stroke="#fff" strokeOpacity={0.7} strokeWidth={2} />}</g>;
}
function Extra({ kind, main, edge, dark }: { kind: 'bow' | 'flower' | 'crown' | 'phones'; main: string; edge: string; dark: boolean }) {
  if (kind === 'phones') return <g fill={dark ? CREAM : BLACK} stroke={edge} strokeWidth={1.5}><rect x={11} y={74} width={13} height={24} rx={6} /><rect x={96} y={74} width={13} height={24} rx={6} /></g>;
  if (kind === 'crown') return <path d="M46 49l-2-15 8 6 8-10 8 10 8-6-2 15Z" fill="#E8C766" stroke="#A88549" strokeWidth={1.5} strokeLinejoin="round" />;
  if (kind === 'bow') return <g transform="rotate(18 90 54)" stroke={edge} strokeWidth={1.5} fill={main}><path d="M90 54c-6-9-15-9-15-1s9 9 15 1Zm0 0c6-9 15-9 15-1s-9 9-15 1Z" /><circle cx={90} cy={54} r={3.6} fill={edge} /></g>;
  return <g transform="translate(90 55)">{[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cx={0} cy={-6} rx={4} ry={5.5} transform={`rotate(${a})`} fill="#F6D9DE" stroke="#D99AA8" strokeWidth={1} />)}<circle r={3.4} fill="#E0B84C" /></g>;
}

/** `level` (1 to 8) and `kg`: the Bella of somebody who trains, see bella-level.ts. Without a level she is simply the mascot. */
export function BellaFigure({ mood = 'calm', size = 96, head = false, level, kg, look, className = '' }: { mood?: Mood; size?: number; head?: boolean; level?: number; kg?: number; look?: BellaLook; className?: string }) {
  const mine = useBellaLook(), l = look ?? mine, GOLD = l.main ?? BELLA_MAIN, GOLD_DARK = l.main ? darker(l.main) : BELLA_EDGE;
  const v = level ?? 0, gold = v === 8 && !l.bell;   // the last step: a golden bell, unless she got a colour of her own
  const bell = gold ? GOLD : l.bell ?? BLACK, dark = !gold && faceOn(bell) === 'light', face = gold || !dark ? BLACK : CREAM, band = gold ? BLACK : GOLD, hat = !!l.head;
  const arm = { stroke: gold ? GOLD_DARK : GOLD, strokeWidth: v ? 4.5 + v * 0.45 : 6, strokeLinecap: 'round' as const, fill: 'none' };
  const a = ARMS[mood], muscle = v >= 4 ? 3.6 + (v - 4) * 0.6 : 0, grow = v ? 0.8 + v * 0.025 : 1;
  const side = (path: string, [mx, my]: [number, number], [wx, wy]: [number, number]) => (
    <><path d={path} {...arm} />{muscle > 0 && <circle cx={mx} cy={my} r={muscle + 2} fill={arm.stroke} />}
      {v >= 3 && <circle cx={wx} cy={wy} r={arm.strokeWidth / 2 + 0.5} fill={CREAM} stroke={GOLD_DARK} strokeWidth={1.2} />}</>
  );
  return (
    <svg width={head ? size : size * 0.92} height={size} viewBox={head ? '5 12 110 110' : '2 8 116 126'} aria-hidden="true" className={`shrink-0 ${className}`}>
      <g transform={grow === 1 ? undefined : `translate(${60 * (1 - grow)} ${131 * (1 - grow)}) scale(${grow})`}>
        {!head && <>{side(a.l, a.lm, WRIST[mood][0])}<g className={mood === 'hello' ? 'bella-wave' : undefined}>{side(a.r, a.rm, WRIST[mood][1])}</g></>}
        {!head && <path d="M46 120v7M74 120v7M41 128h9M70 128h9" stroke={arm.stroke} strokeWidth={6} strokeLinecap="round" fill="none" />}
        {l.extra === 'phones' && <path d="M19 82C10 25 110 25 101 82" fill="none" stroke={dark || gold ? CREAM : BLACK} strokeWidth={5} />}
        {/* the handle */}
        <path d="M39 58C30 30 40 19 60 19s30 11 21 39" fill="none" stroke={GOLD_DARK} strokeWidth={11} strokeLinecap="round" />
        <path d="M39 58C30 30 40 19 60 19s30 11 21 39" fill="none" stroke={GOLD} strokeWidth={8} strokeLinecap="round" />
        {/* the bell, flat at the bottom so it stands */}
        <path d={BODY} fill={bell} stroke={gold ? GOLD_DARK : GOLD} strokeWidth={2} />
        {/* her headband; from 8 kg on with a stripe */}
        {hat && <Hat kind={l.head!} fill={band} edge={gold ? GOLD : GOLD_DARK} />}
        {!hat && <path d="M25.5 65Q60 77 94.5 65L97.8 73Q60 86 22.2 73Z" fill={band} />}
        {!hat && v >= 2 && <path d="M24 69Q60 81.5 96 69" stroke={CREAM} strokeWidth={1.8} fill="none" />}
        {!hat && <path d="M36 57c3-3 7-5 11-6" stroke={CREAM} strokeOpacity={dark ? 0.25 : 0.7} strokeWidth={3.5} strokeLinecap="round" fill="none" />}
        {/* a star on the headband, then a laurel around it */}
        {v >= 6 && <path d="m60 66.5 2.3 4.6 5.1.7-3.7 3.6.9 5.1-4.6-2.4-4.6 2.4.9-5.1-3.7-3.6 5.1-.7Z" fill={gold ? GOLD : CREAM} stroke={gold ? CREAM : GOLD_DARK} strokeWidth={0.8} />}
        {!hat && v >= 7 && <g fill={gold ? GOLD : CREAM}>{[[46, 73.2, 12], [39, 71.7, 16], [74, 73.2, -12], [81, 71.7, -16]].map(([x, y, r]) => <ellipse key={x} cx={x} cy={y} rx={3} ry={1.7} transform={`rotate(${r + (x < 60 ? 25 : -25)} ${x} ${y})`} />)}</g>}
        {l.blush && <g fill="#E58C8C" opacity={0.55}><ellipse cx={36} cy={96} rx={5.5} ry={3.4} /><ellipse cx={84} cy={96} rx={5.5} ry={3.4} /></g>}
        <g style={{ color: face }}>{!(l.eyes === 'shades') && EYES[mood]}{l.eyes && <Wear kind={l.eyes} />}
          <path d={MOUTH[mood]} stroke="currentColor" strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" fill={mood === 'happy' ? 'currentColor' : 'none'} /></g>
        {/* from 20 kg on a lifting belt; the weight is on it */}
        {v >= 5 && <path d="M31 109.500h58q-3 5-7.5 9.2-1.5 1.3-3.5 1.300H42q-2 0-3.5-1.300Q34 114.5 31 109.500Z" fill={gold ? BLACK : GOLD} />}
        {kg != null && !head && <text x={60} y={117} textAnchor="middle" fontSize={8.5} fontWeight={700} fontFamily="var(--font-text), system-ui, sans-serif" fill={v >= 5 && !gold ? BLACK : GOLD}>{kg} kg</text>}
        {l.extra && <Extra kind={l.extra} main={GOLD} edge={GOLD_DARK} dark={dark || gold} />}
        {mood === 'sleep' && !head && <g className="bella-zzz" stroke={GOLD_DARK} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" fill="none">
          <path d={Z} transform="translate(93 46) scale(.7)" /><path d={Z} transform="translate(99 33) scale(.95)" /><path d={Z} transform="translate(106 17) scale(1.2)" /></g>}
      </g>
    </svg>
  );
}
