// Trainbord design tokens: one source for web (CSS variables) and mobile (React Native styles).
// Idea: the athletics track. Light, navy text, wide heavy figures; volt yellow marks the one thing that matters now.
// Disciplines each own one colour, used for that discipline only: strength = ember, run = lane, hybrid = turf.

export const palette = {
  light: {
    ground: '#F3F5F1',    // track-side grey, a hint of green
    surface: '#FFFFFF',
    raised: '#EAEDE7',
    line: '#D8DDD4',
    ink: '#14213D',       // track navy: text, and the dark blocks
    muted: '#56607A',
    ember: '#2342E8',     // cobalt: actions and strength
    emberInk: '#1A32B8',
    emberSoft: '#E3E8FF',
    lane: '#E4570E',      // running
    laneSoft: '#FDE8DC',
    turf: '#0B8A68',      // hybrid, mobility, done
    turfSoft: '#DCF2EA',
    volt: '#D4F53C',      // the highlight: today, progress, the one button that matters
    voltInk: '#14213D',
    danger: '#C62828',
  },
  dark: {
    ground: '#0E1830',
    surface: '#14213D',
    raised: '#1B2A4C',
    line: '#28395F',
    ink: '#F3F5F1',
    muted: '#A3AEC6',
    ember: '#6E86FF',
    emberInk: '#9AABFF',
    emberSoft: '#1E2C66',
    lane: '#FF8A4C',
    laneSoft: '#3D2212',
    turf: '#3CCB9F',
    turfSoft: '#0D3328',
    volt: '#D4F53C',
    voltInk: '#14213D',
    danger: '#F2635E',
  },
} as const;

export type Scheme = keyof typeof palette;
export type ColorName = keyof (typeof palette)['light'];

export const discipline = {
  strength: 'ember',
  run: 'lane',
  hybrid: 'turf',
  conditioning: 'ember',
  mobility: 'turf',
  other: 'muted',
} as const satisfies Record<string, ColorName>;

export const radius = { sm: 4, md: 8, lg: 12, pill: 999 } as const;
export const space = { 1: 4, 2: 8, 3: 12, 4: 16, 5: 24, 6: 32, 7: 48, 8: 64, 9: 96 } as const;

// Archivo, one variable family: expanded and heavy for numbers and headings, normal width for text. Sizes on a 1.25 scale from 16.
export const font = {
  display: 'Archivo',
  text: 'Archivo',
  size: { xs: 13, sm: 14, md: 16, lg: 20, xl: 25, '2xl': 31, '3xl': 39, '4xl': 49, '5xl': 61, '6xl': 76 },
} as const;

const kebab = (s: string) => s.replace(/[A-Z]/g, (m) => '-' + m.toLowerCase());

/** CSS custom properties for one colour scheme, e.g. `--ink:#101318;--ember:#E8470F;…` */
export function cssVars(scheme: Scheme): string {
  return Object.entries(palette[scheme])
    .map(([k, v]) => `--${kebab(k)}:${v}`)
    .join(';');
}
