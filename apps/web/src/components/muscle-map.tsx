'use client';
// A small figure, front and back, with the muscles an exercise trains: the main ones in the accent colour (they pulse
// gently, unless the phone asks for less motion), the ones that help in a lighter shade, the rest grey.
// Muscle keys are the library's: shoulders, chest, biceps, triceps, forearms, abs, obliques, back, traps, lowerback,
// glutes, quads, hamstrings, calves, adductors, abductors, neck.

const LABEL: Record<string, string> = {
  shoulders: 'Shoulders', chest: 'Chest', back: 'Back', triceps: 'Triceps', biceps: 'Biceps', quads: 'Quads', abs: 'Abs',
  glutes: 'Glutes', hamstrings: 'Hamstrings', calves: 'Calves', forearms: 'Forearms', obliques: 'Obliques', lowerback: 'Lower back',
  traps: 'Traps', cardio: 'Heart and lungs', adductors: 'Inner thighs', abductors: 'Outer hips', neck: 'Neck',
};

type Shape = { m: string; d?: string; e?: [number, number, number, number] };   // a path, or an ellipse: cx, cy, rx, ry
const both = (m: string, cx: number, cy: number, rx: number, ry: number): Shape[] => [{ m, e: [cx, cy, rx, ry] }, { m, e: [100 - cx, cy, rx, ry] }];

const FRONT: Shape[] = [
  { m: 'neck', d: 'M45 25h10v7H45z' },
  { m: 'traps', d: 'M44 30 35 35l9 1zM56 30l9 5-9 1z' },
  ...both('shoulders', 31, 40, 7, 7),
  ...both('chest', 42, 45, 8, 6.5),
  ...both('biceps', 27, 56, 4.5, 9),
  ...both('forearms', 24.5, 77, 4, 10),
  { m: 'abs', d: 'M44 53h12v27q-6 4-12 0z' },
  ...both('obliques', 38.5, 66, 3.5, 10.5),
  ...both('abductors', 34.5, 88, 3, 6),
  ...both('adductors', 46.5, 99, 3, 10),
  ...both('quads', 40.5, 108, 6.5, 17),
  ...both('calves', 41, 146, 4.5, 14),
];
const BACK: Shape[] = [
  { m: 'neck', d: 'M45 25h10v5H45z' },
  { m: 'traps', d: 'M50 28 37 37l13 16 13-16z' },
  ...both('shoulders', 31, 40, 7, 7),
  { m: 'back', d: 'M38 44q-2 14 2 24l8 3V54zM62 44q2 14-2 24l-8 3V54z' },
  ...both('triceps', 27, 56, 4.5, 9),
  ...both('forearms', 24.5, 77, 4, 10),
  { m: 'lowerback', d: 'M44 66h12v13H44z' },
  ...both('glutes', 43, 89, 7.5, 7.5),
  ...both('hamstrings', 41, 112, 6, 15),
  ...both('calves', 41, 144, 5.5, 12.5),
];
// the parts that are never trained here: head, hands, knees, feet
const BODY = (
  <g fill="var(--line)">
    <circle cx="50" cy="13" r="10" />
    <circle cx="22.5" cy="92" r="3.5" /><circle cx="77.5" cy="92" r="3.5" />
    <circle cx="41" cy="128" r="3.5" /><circle cx="59" cy="128" r="3.5" />
    <ellipse cx="41" cy="164" rx="4.5" ry="2.5" /><ellipse cx="59" cy="164" rx="4.5" ry="2.5" />
  </g>
);

function Figure({ shapes, title, main, help }: { shapes: Shape[]; title: string; main: Set<string>; help: Set<string> }) {
  return (
    <svg viewBox="0 0 100 170" className="h-44 w-auto" role="img" aria-label={title}>
      {BODY}
      {shapes.map((s, i) => {
        const on = main.has(s.m), half = !on && help.has(s.m);
        const props = {
          fill: on || half ? 'var(--ember)' : 'var(--line)', fillOpacity: on ? 1 : half ? 0.4 : 1,
          stroke: 'var(--surface)', strokeWidth: 0.8,
          className: on ? 'motion-safe:animate-[muscle_2.4s_ease-in-out_infinite]' : undefined,
        };
        return s.e ? <ellipse key={i} cx={s.e[0]} cy={s.e[1]} rx={s.e[2]} ry={s.e[3]} {...props} /> : <path key={i} d={s.d} {...props} />;
      })}
    </svg>
  );
}

export function MuscleMap({ primary, secondary }: { primary: string[]; secondary: string[] }) {
  const main = new Set(primary), help = new Set(secondary.filter((m) => !main.has(m)));
  if (!main.size && !help.size) return null;
  const names = (s: Set<string>) => [...s].map((m) => LABEL[m] ?? m).join(', ');
  return (
    <figure className="mt-4 rounded-md bg-raised p-3">
      <style>{'@keyframes muscle{0%,100%{fill-opacity:1}50%{fill-opacity:.55}}'}</style>
      <div className="flex justify-center gap-6">
        <div className="text-center"><Figure shapes={FRONT} title="Front" main={main} help={help} /><span className="text-xs text-muted">Front</span></div>
        <div className="text-center"><Figure shapes={BACK} title="Back" main={main} help={help} /><span className="text-xs text-muted">Back</span></div>
      </div>
      <figcaption className="mt-2 text-sm">
        {main.size > 0 && <span><span className="mr-1 inline-block size-2.5 rounded-full bg-ember align-middle" aria-hidden />Main: {names(main)}</span>}
        {help.size > 0 && <span className="ml-3 text-muted"><span className="mr-1 inline-block size-2.5 rounded-full bg-ember/40 align-middle" aria-hidden />Also: {names(help)}</span>}
      </figcaption>
    </figure>
  );
}
