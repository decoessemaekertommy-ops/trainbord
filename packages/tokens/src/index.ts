// Trainbord design tokens: one source for web (CSS variables) and mobile (React Native styles).
// Idea: the sports-hall scoreboard. Big condensed numbers carry the data, everything around them stays quiet.
// Disciplines each own one colour, used for that discipline only: strength = ember, run = lane, hybrid = turf.

export const palette = {
  light: {
    ground: '#FFFFFF',
    surface: '#F3F4F6',
    raised: '#FFFFFF',
    line: '#E3E6EA',
    ink: '#101318',
    muted: '#5A6270',
    ember: '#E8470F',
    emberInk: '#B83608',
    emberSoft: '#FDE9E0',
    lane: '#2B5BD7',
    laneSoft: '#E5ECFB',
    turf: '#0E8F84',
    turfSoft: '#DDF2EF',
    danger: '#C62828',
  },
  dark: {
    ground: '#0D0F12',
    surface: '#14171C',
    raised: '#1A1E24',
    line: '#262B33',
    ink: '#F2F4F7',
    muted: '#9AA3B0',
    ember: '#FF5A1F',
    emberInk: '#FF8A5C',
    emberSoft: '#3A1A0C',
    lane: '#5B86F0',
    laneSoft: '#16223F',
    turf: '#2BB5A8',
    turfSoft: '#0E2E2B',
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

export const radius = { sm: 6, md: 10, lg: 16, pill: 999 } as const;
export const space = { 1: 4, 2: 8, 3: 12, 4: 16, 5: 24, 6: 32, 7: 48, 8: 64, 9: 96 } as const;

// Barlow Condensed for numbers and headings, Barlow for text. Sizes on a 1.25 scale from 16.
export const font = {
  display: 'Barlow Condensed',
  text: 'Barlow',
  size: { xs: 13, sm: 14, md: 16, lg: 20, xl: 25, '2xl': 31, '3xl': 39, '4xl': 49, '5xl': 61, '6xl': 76 },
} as const;

const kebab = (s: string) => s.replace(/[A-Z]/g, (m) => '-' + m.toLowerCase());

/** CSS custom properties for one colour scheme, e.g. `--ink:#101318;--ember:#E8470F;…` */
export function cssVars(scheme: Scheme): string {
  return Object.entries(palette[scheme])
    .map(([k, v]) => `--${kebab(k)}:${v}`)
    .join(';');
}
