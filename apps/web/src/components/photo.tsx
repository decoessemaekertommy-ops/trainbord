// Sport photos: one component so every photo loads the same way (lazy, the right width, an alt text) and keeps
// the same treatment. The files are in public/photos as <name>-<width>.webp; widths per photo below.
// Photos support the design: they sit in cards and side panels, never behind text that has to be read.

const WIDTHS: Record<string, number[]> = {
  personal: [480, 831], 'duo-pads': [480, 960, 1385], 'duo-box': [480, 622], 'group-class': [480, 960, 1386], 'group-circuit': [480, 960, 1050],
  hyrox: [438], spinning: [480, 960, 1386], strength: [480, 960, 1386], muscle: [480, 856], running: [354], core: [287],
  stretching: [480, 686], speed: [480, 758], recovery: [480, 610], nutrition: [480, 800],
  cycling: [480, 960, 1600], swimming: [480, 960, 1600], 'after-workout': [480, 960, 1600], 'looking-ahead': [480, 960, 1600], rest: [480, 960, 1600], 'team-sport': [480, 960, 1449],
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
  pt: { name: 'personal', alt: 'A coach spotting a client on a dumbbell press' },
  duo: { name: 'duo-box', alt: 'Two people training together, one on a box jump' },
  groep: { name: 'group-circuit', alt: 'A group resting between rounds of a circuit in a gym', position: 'center 60%' },
  hyrox: { name: 'hyrox', alt: 'An athlete carrying a sandbag on the shoulders', position: 'center 30%' },
  spinning: { name: 'spinning', alt: 'An indoor bike in a dark spinning room', position: 'center 60%' },
};
export const GOAL_PHOTO: Record<string, { name: PhotoName; alt: string; position?: string }> = {
  strength: { name: 'strength', alt: 'An athlete with a barbell on the back, ready to squat' },
  muscle: { name: 'muscle', alt: 'An athlete pressing a kettlebell overhead from the floor' },
  running: { name: 'running', alt: 'A runner on a track at sunset' },
  hyrox: { name: 'hyrox', alt: 'An athlete carrying a sandbag on the shoulders', position: 'center 30%' },
  fat_loss: { name: 'group-class', alt: 'A group class working on mats' },
  core_mobility: { name: 'core', alt: 'An athlete holding a plank on parallettes' },
  stretching: { name: 'stretching', alt: 'An athlete stretching the hamstrings on a terrace' },
  speed: { name: 'speed', alt: 'An athlete in mid-air during a jump' },
  cycling: { name: 'cycling', alt: 'A cyclist on a time-trial bike on the road', position: 'center 60%' },
  triathlon: { name: 'cycling', alt: 'A cyclist on a time-trial bike on the road', position: 'center 60%' },
  swimming: { name: 'swimming', alt: 'A swimmer doing front crawl in a pool lane' },
  team_sport: { name: 'team-sport', alt: 'A team stretching together on the pitch before training', position: 'center 35%' },
};
