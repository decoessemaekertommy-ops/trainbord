'use client';
// Mobility generator: short sessions at home, for the whole body or one goal.
import { MOBILITY_MINUTES, MOBILITY_WEEKS, type MobilityGoal, mobilityName, mobilityPlan } from '@trainbord/core/mobility-plan';
import { useState } from 'react';
import { DayChips } from '@/components/program-days';
import { knownGym } from '@/lib/gym';
import { useT } from '@/lib/i18n';
import { type Made, MadeShell, Pills } from './made-shell';
import { type Ask, dayNames, hold, sum, useFlow } from './steps';

const GOALS: [MobilityGoal, string, string][] = [['all', 'Whole body', 'A bit of everything, to stay supple.'], ['hips', 'Hips', 'Deeper squats and looser hips.'], ['ankles', 'Ankles and calves', 'Bend deeper in your ankle, for squatting, running and jumping.'], ['shoulders', 'Shoulders and upper back', 'Raise your arms more easily and stand up straighter.'], ['hamstrings', 'Back of the legs', 'Towards touching your toes.'], ['split', 'Towards the split', 'Hips, groin and hamstrings, step by step.'], ['desk', 'Loose after sitting', 'Neck, chest and hips, for people who sit a lot.']];
const LEVELS: [1 | 2 | 3, string][] = [[1, 'Beginner'], [2, 'Intermediate'], [3, 'Advanced']];

export function MobilityBuilder() {
  const tx = useT();
  const [goal, setGoal] = useState<MobilityGoal>('all'), [level, setLevel] = useState<1 | 2 | 3>(1), [weeks, setWeeks] = useState<number>(8), [days, setDays] = useState<number[]>([1, 3, 5]), [minutes, setMinutes] = useState<number>(15), [who, setWho] = useState('');
  const [made, setMade] = useState<Made | null>(null);
  async function fill(athlete: string) { const g = await knownGym(athlete); if (g.days.length >= 2) setDays(g.days); if (g.level) setLevel(g.level); }
  const asks: Ask[] = [
    { title: 'Your goal', hint: 'What do you want to work towards?', said: sum(tx(GOALS.find(([k]) => k === goal)![1]), tx(LEVELS[level - 1][1])), check: () => null, body: <>
      <Pills label="Goal" list={GOALS.map(([k, l]) => [k, l] as const)} value={goal} onChange={setGoal} note={GOALS.find(([k]) => k === goal)![2]} />
      <Pills label="Level" list={LEVELS} value={level} onChange={setLevel} />
    </> },
    { title: 'When', hint: 'How long, and on which days?', said: sum(tx('{n} weeks', { n: weeks }), dayNames(days, tx), `${minutes} min`), check: () => (days.length < 2 ? tx('Choose at least two days.') : null), body: <>
      <fieldset><legend className="mb-1.5 text-sm font-semibold">{tx('Training days')}</legend><DayChips value={days} onChange={setDays} /><p className="mt-2 text-sm text-muted">{tx('Often and short works better than long and once.')}</p></fieldset>
      <Pills label="Time per workout" list={MOBILITY_MINUTES.map((m) => [m, `${m} min`] as const)} value={minutes as (typeof MOBILITY_MINUTES)[number]} onChange={setMinutes} />
      <Pills label="Number of weeks" list={MOBILITY_WEEKS.map((n) => [n, String(n)] as const)} value={weeks as (typeof MOBILITY_WEEKS)[number]} onChange={setWeeks} />
    </> },
  ];
  const flow = useFlow(asks, [hold(who, setWho), hold(goal, setGoal), hold(level, setLevel), hold(weeks, setWeeks), hold(days, setDays), hold(minutes, setMinutes)]);
  function make() {
    flow.keep();
    setMade((x) => ({ key: (x?.key ?? 0) + 1, p: mobilityPlan({ goal, level, weeks, days, minutes }), days, race: null, info: { title: `Mobiliteit op maat (${mobilityName(goal).toLowerCase()}): ${weeks} weken`, goal: 'stretching', kind: 'mobility', level: [1, 3, 4][level - 1],
      description: ['Mobiliteit op maat: eerst bewegen, dan stretchen en later ook kracht in je nieuwe bereik. In de eerste en de laatste week meet je hoe ver je komt.', 'Een stretch mag trekken, maar nooit pijn doen.'] } }));
  }
  return (
    <MadeShell mode="mobility" title="Mobility generator" intro="Short sessions at home to become more supple, without material." flow={flow} make={make} who={who} setWho={setWho} onWho={fill} made={made} replaces={(g) => g === 'stretching'} />
  );
}
