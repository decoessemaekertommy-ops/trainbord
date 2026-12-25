// From the posture and movement screening to the warm-up and cool-down of the next session: what the coach ticked
// says which mobility and activation work helps that client, and the generator puts it first. Observations only:
// this aims the preparation, it does not diagnose or treat anything.
import { checked } from './assessment.ts';

export type Aim = 'ankle' | 'glutes' | 'hips' | 'thoracic' | 'shoulder' | 'hamstrings' | 'core' | 'balance';
export const AIM_LABEL: Record<Aim, string> = {
  ankle: 'Ankle mobility', glutes: 'Glute activation (knee control)', hips: 'Hip flexor mobility', thoracic: 'Upper back mobility',
  shoulder: 'Shoulder mobility and control', hamstrings: 'Hamstring mobility', core: 'Core control (neutral back)', balance: 'Balance on one leg',
};

/** Warm-up drills (by name, from the generator data) and cool-down stretches that work on each aim, best first. */
export const AIM_DRILLS: Record<Aim, { warm: string[]; cool: string[] }> = {
  ankle: { warm: ['Enkelcirkels', 'Deep squat hold', 'Kuitheffen', 'Foamrollen kuiten en dijen'], cool: ['Kuitstretch'] },
  glutes: { warm: ['Monster walks met miniband', 'Glute bridges', 'Poortje open, poortje dicht', 'Band squats'], cool: ['Bilstretch (figuur 4)'] },
  hips: { warm: ['Spiderman lunge', 'World’s greatest stretch', '90/90 heupwissel'], cool: ['Heupbuigerstretch'] },
  thoracic: { warm: ['Open boek', 'Thoracale rotatie op handen en knieën', 'Foamrollen bovenrug'], cool: [] },
  shoulder: { warm: ['Wall slides', 'Y-T-W heffen', 'Band pull-aparts', 'Scapula push-ups'], cool: [] },
  hamstrings: { warm: ['Beenzwaaien voor-achter', 'Inchworms'], cool: ['Hamstringstretch'] },
  core: { warm: ['Dead bug', 'Bird dog'], cool: [] },
  balance: { warm: ['Balans op één been'], cool: [] },
};

/** Which ticked observation points to which aim. */
const RULES: [RegExp, Aim[]][] = [
  [/^Feet flatten$|^Feet roll in/, ['ankle', 'glutes']],
  [/^Feet turn(ed)? out/, ['ankle', 'glutes']],
  [/^Heels come up$/, ['ankle']],
  [/^Knees? (move )?in|^Knee moves in/, ['glutes']],
  [/^Hip drops or rises$/, ['glutes', 'balance']],
  [/^Trunk leans far forward$/, ['ankle', 'hips']],
  [/^Arms fall forward$|^Shoulders rounded forward$|^Head forward$|^More rounded upper back/, ['thoracic', 'shoulder']],
  [/^Lower back arches$|^More hollow lower back|^Pelvis tilted forward$/, ['hips', 'core']],
  [/^Lower back rounds$/, ['hamstrings']],
  [/^Weight shift|^Loses balance$/, ['balance']],
  [/^Trunk rotates$|^Trunk leans to the side$/, ['core']],
  [/^Resting thigh rises|^Resting knee straightens|^Resting thigh moves out/, ['hips']],
  [/^Shoulders rise$|^Thumbs do not reach the wall$/, ['shoulder', 'thoracic']],
];

/** The aims from one screening, most often pointed at first, at most `max`. */
export function aimsFromScreening(a: Record<string, unknown>, max = 3): Aim[] {
  const score = new Map<Aim, number>();
  const add = (aims: Aim[]) => { for (const x of aims) score.set(x, (score.get(x) ?? 0) + 1); };
  for (const [k, v] of Object.entries(a)) {
    for (const o of typeof v === 'string' ? checked(v) : []) for (const [re, aims] of RULES) if (re.test(o)) add(aims);
    if (/^aslr_/.test(k) && /not good|acceptable/.test(String(v))) add(['hamstrings']);
    if (/^shoulder_[rl]$/.test(k) && /not good|acceptable/.test(String(v))) add(['shoulder', 'thoracic']);
  }
  const order = Object.keys(AIM_LABEL) as Aim[];
  return [...score.entries()].sort((x, y) => y[1] - x[1] || order.indexOf(x[0]) - order.indexOf(y[0])).slice(0, max).map(([k]) => k);
}

/** The start of the titles of the catalogue programs for each overall posture of the screening; '' when none is needed. */
const POSTURE_PROGRAM: Record<string, string> = {
  'Pronation distortion': 'Houding: pronation distortion (', 'More kyphosis': 'Houding: versterkte kyfose (', 'More lordosis': 'Houding: versterkte lordose (',
  'Kyphosis and lordosis': 'Houding: versterkte kyfose en lordose (', 'Flat back': 'Houding: flatback', 'Sway back': 'Houding: swayback',
};
export const postureProgram = (postType: unknown): string => POSTURE_PROGRAM[String(postType ?? '')] ?? '';
