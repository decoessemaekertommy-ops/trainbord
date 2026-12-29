import { OLDER, type PhotoInput, type WorkoutPhoto, photoFor } from '@trainbord/core/photo-for';

// Sport photos: one component so every photo loads the same way (lazy, the right width, an alt text) and keeps
// the same treatment. The files are in public/photos as <name>-<width>.webp; widths per photo below.
// A replaced photo gets a new name (meal-lunch-2): devices keep photos they saw before.
// Photos support the design: they sit in cards and side panels, never behind text that has to be read.

const WIDTHS: Record<string, number[]> = {
  personal: [480, 831], 'duo-box': [480, 622], 'group-circuit': [480, 960, 1050], spinning: [480, 960, 1386], strength: [480, 960, 1386], speed: [480, 758],
  muscle: [480, 960, 1600], running: [480, 960, 1600], hyrox: [480, 960, 1600], 'fat-loss': [480, 960, 1600], core: [480, 960, 1600], 'team-floor': [480, 960, 1600], flexibility: [480, 960, 1600], cycling: [480, 960, 1600], swimming: [480, 960, 1600], 'after-workout': [480, 960, 1600], 'looking-ahead': [480, 960, 1600], rest: [480, 960, 1600], 'coach-talk': [480, 960, 1600], 'swiss-jump': [480, 960, 1346],
  'meal-breakfast-2': [480, 960, 1600], 'meal-lunch-2': [480, 960, 1600], 'meal-dinner-2': [480, 960, 1600], 'meal-snack': [480, 960, 1600], 'team-gym': [480, 960, 1600], 'all-programs': [480, 960, 1600], boxing: [480, 960, 1600],
  // cropped from photos the owner chose on Pexels (free to use)
  'coach-posture': [480, 960, 1600], kettlebell: [480, 960, 1600], 'running-track': [480, 960, 1600], 'mobility-class': [480, 960, 1600], 'battle-ropes': [480, 960], 'over-50': [480, 960, 1600],
};
export type PhotoName = keyof typeof WIDTHS;
const base = process.env.NEXT_PUBLIC_BASE_PATH || '';

export function Photo({ name, alt, sizes = '(min-width: 1024px) 33vw, 100vw', className = '', position = 'center', eager = false }: {
  name: PhotoName; alt: string; sizes?: string; className?: string; position?: string; eager?: boolean;
}) {
  const w = WIDTHS[name];
  return (
    // eslint-disable-next-line @next/next/no-img-element -- static export: no image optimisation server; sizes are made ahead
    <img src={`${base}/photos/${name}-${w[0]}.webp`} srcSet={w.map((x) => `${base}/photos/${name}-${x}.webp ${x}w`).join(', ')} sizes={sizes}
      alt={alt} loading={eager ? 'eager' : 'lazy'} decoding="async" style={{ objectPosition: position }}
      className={`h-full w-full object-cover ${className}`} />
  );
}

/** Photos for the generator's kinds of training and the programs' goals. Missing ones keep their icon. */
export const MODE_PHOTO: Record<string, { name: PhotoName; alt: string; position?: string }> = {
  program: { name: 'strength', alt: 'An athlete with a barbell on the back, ready to squat', position: 'center 8%' },
  pt: { name: 'personal', alt: 'A coach spotting a client on a dumbbell press' },
  duo: { name: 'duo-box', alt: 'Two people training together, one on a box jump' },
  groep: { name: 'group-circuit', alt: 'A group resting between rounds of a circuit in a gym', position: 'center 60%' },
  hyrox: { name: 'hyrox', alt: 'An athlete throwing a wall ball at a competition', position: 'center 55%' },
  combo: { name: 'running', alt: 'A runner outside' },
  bike: { name: 'cycling', alt: 'A cyclist on a time-trial bike on the road', position: 'center 50%' },
  swim: { name: 'swimming', alt: 'A swimmer doing front crawl in a pool lane', position: 'center 50%' },
  mobility: { name: 'mobility-class', alt: 'A group bending forward on their mats', position: 'center 45%' },
  hyroxplan: { name: 'team-gym', alt: 'Team players training together in the gym, one doing a dumbbell row on a bench', position: 'center 40%' },
  run: { name: 'running-track', alt: 'A runner on an athletics track in low sunlight', position: '30% 60%' },
  tri: { name: 'speed', alt: 'An athlete in mid-air during a jump', position: 'center 22%' },
  run1: { name: 'running', alt: 'A runner outside' },
  combo1: { name: 'speed', alt: 'An athlete in mid-air during a jump', position: 'center 22%' },
  bike1: { name: 'cycling', alt: 'A cyclist on a time-trial bike on the road', position: 'center 50%' },
  swim1: { name: 'swimming', alt: 'A swimmer doing front crawl in a pool lane', position: 'center 50%' },
  brick: { name: 'running-track', alt: 'A runner on an athletics track in low sunlight', position: '30% 60%' },
  mob1: { name: 'flexibility', alt: 'A woman stretching in a split on the floor', position: 'center 45%' },
  spinning: { name: 'spinning', alt: 'An indoor bike in a dark spinning room', position: 'center 60%' },
  boxing: { name: 'boxing', alt: 'A boxer with wrapped hands in his guard, in black and white', position: 'center 30%' },
  swissjump: { name: 'swiss-jump', alt: 'A woman jumping high above a fitness trampoline in a hall with tall windows', position: 'center 12%' },
};
export const GOAL_PHOTO: Record<string, { name: PhotoName; alt: string; position?: string }> = {
  '': { name: 'all-programs', alt: 'A barbell and a kettlebell on the gym floor', position: 'center 55%' },   // no goal picked: all programs
  strength: { name: 'strength', alt: 'An athlete with a barbell on the back, ready to squat', position: 'center 8%' },
  muscle: { name: 'muscle', alt: 'An athlete pulling a lat pulldown, back muscles working', position: 'center 15%' },
  running: { name: 'running-track', alt: 'A runner on an athletics track in low sunlight', position: 'center 52%' },
  hyrox: { name: 'hyrox', alt: 'An athlete throwing a wall ball at a competition', position: 'center 70%' },
  fat_loss: { name: 'fat-loss', alt: 'A coach holding the feet of a client doing sit-ups with a weight plate', position: 'center 50%' },
  core_mobility: { name: 'core', alt: 'A man doing a push-up on a mat outside', position: 'center 75%' },
  posture: { name: 'coach-posture', alt: 'A coach helping a client hold a stick overhead', position: 'center 25%' },
  team_sport: { name: 'team-gym', alt: 'Team players training together in the gym, one doing a dumbbell row on a bench', position: 'center 40%' },
  stretching: { name: 'mobility-class', alt: 'A group bending forward on their mats', position: 'center 45%' },
  speed: { name: 'speed', alt: 'An athlete in mid-air during a jump', position: 'center 22%' },
  cycling: { name: 'cycling', alt: 'A cyclist on a time-trial bike on the road', position: 'center 50%' },
  triathlon: { name: 'cycling', alt: 'A cyclist on a time-trial bike on the road', position: 'center 50%' },
  swimming: { name: 'swimming', alt: 'A swimmer doing front crawl in a pool lane', position: 'center 50%' },
  boxing: { name: 'boxing', alt: 'A boxer with wrapped hands in his guard, in black and white', position: 'center 30%' },
};

/** The photo of a program: by its goal, except for programs for people over 50. */
export const programPhoto = (p: { goal: string; title: string }) => (OLDER.test(p.title) ? { name: 'over-50', alt: 'A man with grey hair doing a Russian twist with a medicine ball', position: 'center 35%' } : GOAL_PHOTO[p.goal]) as (typeof GOAL_PHOTO)[string] | undefined;

/** One photo per meal for the recipes: every recipe of that meal shows it. */
export const MEAL_PHOTO: Record<string, { name: PhotoName; alt: string; position?: string }> = {
  breakfast: { name: 'meal-breakfast-2', alt: 'A breakfast table on a terrace with bread, cheese, olives, vegetables and tea', position: 'center 62%' },
  lunch: { name: 'meal-lunch-2', alt: 'Friends sharing a meal with salad, roasted vegetables and bread at a sunny table', position: 'center 55%' },
  dinner: { name: 'meal-dinner-2', alt: 'A dinner table with a fresh salad and salmon in warm evening light', position: 'center 60%' },
  snack: { name: 'meal-snack', alt: 'Snacks on a picnic blanket: vegetable sticks, mozzarella skewers, grapes and hummus', position: 'center 45%' },
};

/** What has to stay in view when a photo is cut to a wide strip. */
const STRIP: Record<WorkoutPhoto, string> = {
  strength: 'center 20%', muscle: 'center 25%', 'all-programs': 'center 45%', kettlebell: 'center 22%', 'running-track': 'center 72%', cycling: 'center 60%', swimming: 'center 45%', spinning: 'center 32%', boxing: 'center 33%',
  'swiss-jump': 'center 4%', hyrox: 'center 75%', speed: 'center 35%', core: 'center 72%', 'mobility-class': 'center 45%', 'battle-ropes': 'center 55%', 'coach-talk': 'center 28%', 'coach-posture': 'center 25%', personal: 'center 35%', 'duo-box': 'center 48%',
  'group-circuit': 'center 55%', 'over-50': 'center 30%',
};
/** A wide strip with the photo that fits a workout or a class. It is decoration next to the title, so it has no alt text. */
export function WorkoutStrip({ w, className = '', eager = false, sizes }: { w: PhotoInput; className?: string; eager?: boolean; sizes?: string }) {
  const name = photoFor(w);
  return <div aria-hidden="true" className={`overflow-hidden bg-raised print:hidden ${className}`}><Photo name={name} alt="" position={STRIP[name]} eager={eager} sizes={sizes ?? '(min-width: 1024px) 900px, 100vw'} /></div>;
}
