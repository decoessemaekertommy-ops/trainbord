// The badges: struck coins in the app's own look. Champagne, stone and black, thin lines, the figure in the serif of the headings.
// Each family has its own engraving on the rim; the metal gets darker and richer with the level. Our own drawings, as SVG text.

const ICON: Record<string, string> = {
  trainings: '<path d="M-9 0H9M-9-4.500V4.500M-6-7V7M6-7V7M9-4.500V4.500"/>',
  weeks: '<rect x="-7.500" y="-6" width="15" height="13" rx="1.500"/><path d="M-7.500-2h15M-3.500-8.500v4M3.500-8.500v4M-3 2.700l2.200 2 4-4"/>',
  records: '<path d="M-8 7-2.500 0 1 3.500 8-6M3-6h5v5"/>',
  kilos: '<path d="M-3.800-1.500-5-6.500q-.5-2.500 2-2.500h6q2.500 0 2 2.500L3.800-1.500M-4.500 8.500a6 6 0 1 1 9 0Z"/>',
};
const spokes = (n: number, r1: number, r2: number, every = 0, r3 = r1) => Array.from({ length: n }, (_, i) => {
  const a = (2 * Math.PI * i) / n, r = every && i % every === 0 ? r3 : r1, x = Math.sin(a), y = -Math.cos(a);
  return `M${(x * r).toFixed(2)} ${(y * r).toFixed(2)}L${(x * r2).toFixed(2)} ${(y * r2).toFixed(2)}`;
}).join('');
const dots = (n: number, r: number, size: number) => Array.from({ length: n }, (_, i) => {
  const a = (2 * Math.PI * i) / n;
  return `<circle cx="${(Math.sin(a) * r).toFixed(2)}" cy="${(-Math.cos(a) * r).toFixed(2)}" r="${size}"/>`;
}).join('');
/** The engraving between the edge and the middle, in the colour of the lines. */
const RIM: Record<string, (c: string) => string> = {
  trainings: (c) => `<path d="${spokes(60, 45.500, 49, 5, 43.500)}" stroke="${c}" stroke-width=".9"/>`,   // the minutes of a clock
  weeks: (c) => `<g fill="${c}">${dots(52, 46.500, 0.95)}</g>`,                                          // a dot for every week of the year
  records: (c) => `<path d="${spokes(96, 42.500, 49.500)}" stroke="${c}" stroke-width=".6"/>`,           // fine rays
  kilos: (c) => `<circle r="48.500" fill="none" stroke="${c}" stroke-width=".7"/><circle r="46" fill="none" stroke="${c}" stroke-width=".7"/><circle r="43.500" fill="none" stroke="${c}" stroke-width=".7"/>`,   // the grooves of a weight plate
};
// level: [face light, face dark, edge, lines, figure]
const LEVEL = [
  ['#FFFDF8', '#EFE8DB', '#B9A07A', '#A88C62', '#2A2620'],   // ivory
  ['#EFEAE0', '#D5CCBC', '#A79B86', '#8C8069', '#201D18'],   // stone
  ['#F1E1BF', '#D3B57E', '#A98849', '#8C6D33', '#241C0E'],   // champagne
  ['#6E7159', '#4B4E3C', '#C9AE78', '#CDB98C', '#F7F1E3'],   // olive
  ['#B98E4C', '#8A6429', '#E9D3A2', '#EBD7AB', '#FFF9EA'],   // old gold
  ['#2B2925', '#121110', '#B8975A', '#A88B55', '#EAD7AE'],   // black
  ['#1D1B18', '#050505', '#E3C688', '#D2B272', '#F3DDA9'],   // black and gold
];
const NONE = ['var(--surface)', 'var(--raised)', 'var(--line)', 'var(--line)', 'var(--muted)'];

/** The inside of the badge's <svg viewBox="-56 -56 112 112">. `id` keeps the colours of two badges on one screen apart. */
export function badgeArt(family: string, tier: number, label: string, id: string, won: boolean): string {
  const [hi, lo, edge, line, figure] = won ? LEVEL[Math.min(tier, LEVEL.length - 1)] : NONE;
  const size = label.length > 4 ? 23 : label.length > 2 ? 28 : 34;
  return `<defs><linearGradient id="${id}f" x1=".15" y1="0" x2=".85" y2="1"><stop offset="0" stop-color="${hi}"/><stop offset="1" stop-color="${lo}"/></linearGradient><clipPath id="${id}c"><circle r="52"/></clipPath></defs>`
    + `<circle r="52.500" fill="url(#${id}f)" stroke="${edge}" stroke-width="${won ? 2 : 1.2}"/>`
    + `<g fill="none">${RIM[family](line)}</g>`
    + `<circle r="39.500" fill="none" stroke="${edge}" stroke-width="${won ? 1.1 : 0.9}"/>`
    + `<g transform="translate(0 -17)" fill="none" stroke="${won ? line : figure}" stroke-width="1.500" stroke-linecap="round" stroke-linejoin="round">${ICON[family]}</g>`
    + `<text y="${label.length > 4 ? 18 : 20}" text-anchor="middle" font-size="${size}" fill="${figure}" letter-spacing="-.6" style="font-family:var(--font-serif),Georgia,serif;font-variant-numeric:lining-nums">${label}</text>`
    + (won ? `<g clip-path="url(#${id}c)"><path class="badge-sheen" d="M-90-60h26l-40 120h-26Z" fill="#fff" opacity=".28"/></g>` : '');
}
