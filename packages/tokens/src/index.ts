// Trainbord design tokens: one source for web (CSS variables) and mobile (React Native styles).
// Idea: understated luxury. White and black carry the interface, warm greys do the quiet work, champagne gold
// marks only small, intentional details. Disciplines keep one muted colour each: strength = ember (black),
// run = lane (bronze), hybrid and mobility = turf (olive).

export const palette = {
  light: {
    ground: '#FAF9F6',    // soft off-white: the page
    surface: '#FFFFFF',   // cards, fields
    raised: '#F3F1EC',    // quiet fills: hover, selected, secondary buttons
    line: '#E6E3DD',      // hairlines
    ink: '#111111',       // text, primary buttons, the dark blocks
    muted: '#6E6C67',     // secondary text (warm grey, kept dark enough to read)
    ember: '#111111',     // actions: black
    emberInk: '#2E2E2C',
    emberSoft: '#EFECE6',
    lane: '#A98B60',      // running: muted bronze
    laneSoft: '#F3ECE1',
    turf: '#5F6152',      // done, hybrid, mobility: olive
    turfSoft: '#ECEDE5',
    volt: '#EFE8DA',      // the highlight: champagne ivory (on dark blocks and active items)
    voltInk: '#111111',
    gold: '#C5A267',      // champagne gold: small details only (marks, rules, active dots)
    goldInk: '#8C6E3F',   // gold that reads as text
    goldSoft: '#F3ECDD',
    danger: '#9E3B32',    // muted red
  },
  dark: {
    ground: '#0B0B0B',
    surface: '#111111',
    raised: '#1C1C1B',
    line: '#2A2A28',
    ink: '#F5F4F0',
    muted: '#A19F99',
    ember: '#F5F4F0',     // on dark, the primary action is light
    emberInk: '#FFFFFF',
    emberSoft: '#2A2A28',
    lane: '#C9AE85',
    laneSoft: '#2B251C',
    turf: '#A7A996',
    turfSoft: '#22231E',
    volt: '#EFE8DA',
    voltInk: '#111111',
    gold: '#C5A267',
    goldInk: '#D6BB8A',
    goldSoft: '#2B251C',
    danger: '#E0857B',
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

export const radius = { sm: 4, md: 8, lg: 14, pill: 999 } as const;
export const space = { 1: 4, 2: 8, 3: 12, 4: 16, 5: 24, 6: 32, 7: 48, 8: 64, 9: 96 } as const;

// Newsreader (editorial serif) for large headings, Geist (clean sans) for everything else. Sizes on a 1.25 scale from 16.
export const font = {
  display: 'Newsreader',
  text: 'Geist',
  size: { xs: 13, sm: 14, md: 16, lg: 20, xl: 25, '2xl': 31, '3xl': 39, '4xl': 49, '5xl': 61, '6xl': 76 },
} as const;

const kebab = (s: string) => s.replace(/[A-Z]/g, (m) => '-' + m.toLowerCase());

/** CSS custom properties for one colour scheme, e.g. `--ink:#101318;--ember:#E8470F;…` */
export function cssVars(scheme: Scheme): string {
  return Object.entries(palette[scheme])
    .map(([k, v]) => `--${kebab(k)}:${v}`)
    .join(';');
}
