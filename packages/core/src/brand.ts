// A company's own colour in place of the champagne of Trainbord. The colour is made lighter or darker until text in it
// can be read on the page, so no company can pick something nobody can see.
type RGB = [number, number, number];
const rgb = (h: string): RGB => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as RGB;
const hex = (c: RGB) => `#${c.map((x) => Math.round(Math.min(255, Math.max(0, x))).toString(16).padStart(2, '0')).join('')}`;
const mix = (a: RGB, b: RGB, t: number): RGB => a.map((x, i) => x + (b[i] - x) * t) as RGB;
const lum = (c: RGB) => { const [r, g, b] = c.map((x) => { const v = x / 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
export const contrast = (a: string, b: string) => { const x = lum(rgb(a)), y = lum(rgb(b)); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };

export const isColour = (s: unknown): s is string => typeof s === 'string' && /^#[0-9a-f]{6}$/i.test(s);
/** Moves a colour towards black or white until it stands out enough. */
function until(c: RGB, on: string, min: number, to: RGB): string {
  for (let t = 0; t <= 1; t += 0.04) { const x = hex(mix(c, to, t)); if (contrast(x, on) >= min) return x; }
  return hex(to);
}
export type Brand = { gold: string; goldInk: string; goldSoft: string };
/** The whole look: on light, on dark, and Bella (her handle and headband, and its darker edge). */
export type Look = { light: Brand; dark: Brand; bella: { main: string; edge: string } };
export function brandColours(accent: string): Look | null {
  if (!isColour(accent)) return null;
  const c = rgb(accent), black: RGB = [0, 0, 0], white: RGB = [255, 255, 255];
  const main = until(c, '#111111', 5, white);
  return {
    bella: { main, edge: hex(mix(rgb(main), black, 0.2)) },
    light: { gold: until(c, '#FAF9F6', 1.9, black), goldInk: until(c, '#F3F1EC', 4.5, black), goldSoft: hex(mix(c, white, 0.86)) },
    dark: { gold: until(c, '#111111', 3, white), goldInk: until(c, '#1C1C1B', 4.5, white), goldSoft: hex(mix(c, [17, 17, 17], 0.8)) },
  };
}
/** Colours that suit the black and cream of the app. */
export const BRAND_COLOURS: { name: string; hex: string }[] = [
  { name: 'Champagne', hex: '#C5A267' }, { name: 'Copper', hex: '#B4734A' }, { name: 'Burgundy', hex: '#8C2F39' }, { name: 'Forest green', hex: '#3E6B4F' },
  { name: 'Petrol', hex: '#2F6F7A' }, { name: 'Night blue', hex: '#3A5A94' }, { name: 'Plum', hex: '#7A4E7E' }, { name: 'Silver', hex: '#8E949B' },
];
