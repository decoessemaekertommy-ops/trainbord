// A picture to share, as a story (1080 × 1920) or square (1080 × 1080), in four looks. Drawn on this device, also the
// person's own photo: nothing is uploaded. Only what they did is on it: no name, no body weight, no pain.
import { contrast } from '@trainbord/core/brand';
import { BELLA_EDGE, BELLA_MAIN } from '@/components/bella-figure';

export type ShareCard = {
  over: string; title: string;                        // small line above, and the title
  big: { value: string; label: string } | null;
  stats: [string, string][];                          // value, label: up to three
  lines: { head: string; items: string[] } | null;    // records, or the best of the year
  records?: [string, string];                         // the records as one number, where there is no room for the list
  foot: string;
};
export type Style = 'dark' | 'photo' | 'light' | 'colour';
export type Shape = 'story' | 'square';
export type Look = {
  style: Style; shape: Shape; photo: ImageBitmap | null; bella: SVGSVGElement | null;
  brand: { name: string; logo: string | null } | null;
  gold: string; ink: string; bellaMain: string; bellaEdge: string;   // the colour of the app on black, the same as text on cream, and Bella's
};

const load = (src: string) => new Promise<HTMLImageElement | null>((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });

export async function drawCard(c: ShareCard, o: Look): Promise<File> {
  const css = getComputedStyle(document.documentElement), serif = `${css.getPropertyValue('--font-serif') || ''}, Georgia, serif`.replace(/^, /, ''), sans = `${css.getPropertyValue('--font-text') || ''}, system-ui, sans-serif`.replace(/^, /, '');
  await Promise.all([document.fonts.load(`400 100px ${serif}`), document.fonts.load(`500 40px ${sans}`)]).catch(() => { /* the fallback fonts then */ });
  const sq = o.shape === 'square', W = 1080, H = sq ? 1080 : 1920, M = sq ? 76 : 96;
  // a story keeps clear of the top and bottom, where Instagram puts the profile and the reply box
  const TOP = sq ? 76 : 214, END = H - (sq ? 76 : 214), low = o.style === 'photo' || o.style === 'colour';
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const x = cv.getContext('2d')!;
  const on = contrast(o.gold, '#111111') >= contrast(o.gold, '#FFFFFF') ? '#111111' : '#FFFFFF';
  const P = {
    dark: { text: '#F5F4F0', soft: '#A19F99', gold: o.bellaMain, rule: '#2A2A28' },
    light: { text: '#111111', soft: '#6B6964', gold: o.ink, rule: '#DEDBD3' },
    photo: { text: '#FFFFFF', soft: '#FFFFFFCC', gold: '#FFFFFF', rule: '#FFFFFF55' },
    colour: { text: on, soft: `${on}CC`, gold: on, rule: `${on}44` },
  }[o.style];

  // ── the ground ──
  x.fillStyle = o.style === 'light' ? '#FAF9F6' : o.style === 'colour' ? o.gold : '#0B0B0B'; x.fillRect(0, 0, W, H);
  if (o.style === 'photo' && o.photo) {
    const k = Math.max(W / o.photo.width, H / o.photo.height), w = o.photo.width * k, h = o.photo.height * k;
    x.drawImage(o.photo, (W - w) / 2, (H - h) / 2, w, h);
    const shade = x.createLinearGradient(0, 0, 0, H);   // dark enough to read on, whatever the photo is
    for (const [at, a] of [[0, 0.62], [0.24, 0.16], [0.4, 0.2], [0.62, 0.72], [1, 0.9]]) shade.addColorStop(at, `rgba(8,8,8,${a})`);
    x.fillStyle = shade; x.fillRect(0, 0, W, H);
  }
  if (o.style === 'dark') {
    const light = x.createRadialGradient(W / 2, -160, 60, W / 2, -160, 1150);   // lit from above, like the dark panels in the app
    light.addColorStop(0, `${o.gold}55`); light.addColorStop(1, `${o.gold}00`); x.fillStyle = light; x.fillRect(0, 0, W, H);
  }
  if (!low) { const e = sq ? 28 : 44; x.strokeStyle = `${o.gold}80`; x.lineWidth = 2; x.beginPath(); x.roundRect(e, e, W - 2 * e, H - 2 * e, 36); x.stroke(); }

  let draw = true;   // the texts at the bottom are measured first
  const put = (s: string, px: number, py: number, font: string, color: string, align: CanvasTextAlign = 'left') => { if (!draw) return; x.font = font; x.fillStyle = color; x.textAlign = align; x.fillText(s, px, py); };
  /** The largest size at which it fits on one line. */
  const fit = (s: string, weight: number, fam: string, size: number, width: number, min = 40) => { let z = size; for (; z > min; z -= 4) { x.font = `${weight} ${z}px ${fam}`; if (x.measureText(s).width <= width) break; } return z; };
  const wrap = (s: string, font: string, width: number, max: number) => {
    x.font = font; const out: string[] = []; let now = '';
    for (const w of s.split(/\s+/)) { const n = now ? `${now} ${w}` : w; if (now && x.measureText(n).width > width) { out.push(now); now = w; } else now = n; }
    if (now) out.push(now);
    if (out.length <= max) return out;
    const cut = out.slice(0, max); let l = cut[max - 1]; while (l && x.measureText(`${l}…`).width > width) l = l.slice(0, -1); cut[max - 1] = `${l.trimEnd()}…`; return cut;
  };

  // ── the mark: Trainbord, or the company ──
  const logo = o.brand?.logo ? await load(o.brand.logo) : null, mh = sq ? 68 : 84;
  let tx = M;
  if (logo) {
    const pad = o.style === 'dark' ? 0 : 12;   // logos are chosen for black, so elsewhere they stand on a black tile
    const h = mh - 2 * pad, w = Math.min(280, (logo.width / logo.height) * h), hh = (logo.height / logo.width) * w;
    if (pad) { x.fillStyle = '#111111'; x.beginPath(); x.roundRect(M, TOP, w + 2 * pad, mh, 18); x.fill(); }
    x.drawImage(logo, M + pad, TOP + pad + (h - hh) / 2, w, hh); tx = M + w + 2 * pad + 26;
  } else if (!o.brand) {
    const k = mh / 84; x.strokeStyle = P.gold; x.lineWidth = 2.5; x.beginPath(); x.roundRect(M, TOP, mh, mh, 22 * k); x.stroke();
    x.save(); x.translate(M + 18 * k, TOP + 18 * k); x.scale(2 * k, 2 * k); x.lineWidth = 1.5; x.lineCap = 'round'; x.stroke(new Path2D('M6 7h12M6 4.5v5M18 4.5v5M3.5 5.75v2.5M20.5 5.75v2.5M12 7v13')); x.restore();
    tx = M + mh + 26;
  }
  const mark = o.brand?.name || 'Trainbord';
  put(mark, tx, TOP + mh * 0.73, `400 ${fit(mark, 400, serif, sq ? 48 : 58, W - M - tx, 30)}px ${serif}`, P.text);

  // ── the texts, from y down; returns where they end ──
  const S = sq ? { over: 30, title: 66, titles: 1, big: 190, label: 34, stat: 54, sub: 27, head: 38, item: 31, items: 2 }
    : { over: 36, title: low ? 76 : 92, titles: low ? 1 : 2, big: o.style === 'colour' ? 400 : low ? 200 : 250, label: 40, stat: 72, sub: 32, head: 50, item: 38, items: low ? 2 : 3 };
  // on a photo the person is what it is about: the records are one number there
  const short = o.style === 'photo' || (o.style === 'colour' && sq), lines = short ? null : c.lines, tight = sq ? 0.72 : 1;
  const stats = short && c.records && c.stats.length < 3 ? [...c.stats, c.records] : c.stats;
  const texts = (from: number) => {
    let y = from + S.over;
    put(c.over, M, y, `500 ${S.over}px ${sans}`, P.soft); y += S.title * 1.08;
    const ts = wrap(c.title, `400 ${S.title}px ${serif}`, W - 2 * M, S.titles);
    ts.forEach((l, i) => { if (i) y += S.title * 1.08; put(l, M, y, `400 ${S.title}px ${serif}`, P.text); });
    if (c.big) {
      const z = fit(c.big.value, 400, serif, S.big, W - 2 * M);
      y += z * 0.74 + (sq ? 34 : 70); put(c.big.value, M - z * 0.025, y, `400 ${z}px ${serif}`, P.gold);
      y += S.label * 1.05 + z * 0.12; put(c.big.label, M, y, `500 ${S.label}px ${sans}`, P.text);
    }
    y += 66 * tight; if (draw) { x.strokeStyle = P.rule; x.lineWidth = 2; x.beginPath(); x.moveTo(M, y); x.lineTo(W - M, y); x.stroke(); }
    y += S.stat + 34 * tight; const col = (W - 2 * M) / Math.max(1, stats.length);
    stats.forEach(([v, l], i) => { put(v, M + i * col, y, `450 ${fit(v, 450, sans, S.stat, col - 24)}px ${sans}`, P.text); put(l, M + i * col, y + S.sub * 1.5, `500 ${fit(l, 500, sans, S.sub, col - 20, 20)}px ${sans}`, P.soft); });
    y += S.sub * 1.5;
    if (lines) {
      y += S.head + 52 * tight; put(lines.head, M, y, `400 ${S.head}px ${serif}`, P.gold); y += 8;
      const room = W - 2 * M - (sq && !low && o.bella ? 260 : 0);
      for (const it of lines.items.slice(0, S.items)) { y += S.item * 1.46; put(wrap(it, `500 ${S.item}px ${sans}`, room, 1)[0], M, y, `500 ${S.item}px ${sans}`, P.text); }
    }
    return y;
  };
  let start = TOP + mh + (sq ? 40 : 120);
  if (low) { draw = false; start = END - (c.foot && !sq ? 84 : 6) - texts(0); draw = true; }
  const y = texts(start);
  if (c.foot && !(sq && low)) put(c.foot, M, END, `500 ${sq ? 27 : 34}px ${sans}`, P.soft);

  if (o.bella) {
    const [main, edge] = o.style === 'colour' ? ['#F6F0E4', '#CFC6B4'] : [o.bellaMain, o.bellaEdge];   // cream on her own colour, or she would disappear
    const svg = o.bella.cloneNode(true) as SVGSVGElement; svg.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); svg.setAttribute('width', '736'); svg.setAttribute('height', '800');
    const src = new XMLSerializer().serializeToString(svg).replaceAll(BELLA_MAIN, main).replaceAll(BELLA_EDGE, edge);
    const img = await load(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(src)}`);
    if (img) {
      const free = low ? start - (sq ? TOP - 20 : TOP + mh + 30) - 24 : END - y - (sq ? -70 : 10);
      const h = Math.min(free, o.style === 'photo' ? (sq ? 190 : 260) : o.style === 'colour' ? (sq ? 330 : 520) : sq ? 260 : 400), w = h * 0.92;
      if (h >= 120) x.drawImage(img, W - M - w + 16, low ? start - 24 - h : END - h + 10, w, h);
    }
  }
  const blob = await new Promise<Blob>((ok, no) => cv.toBlob((b) => (b ? ok(b) : no(new Error('no image'))), o.style === 'photo' ? 'image/jpeg' : 'image/png', 0.92));
  const name = mark.normalize('NFD').replace(/[^A-Za-z0-9 _-]/g, '').trim() || 'Trainbord';
  return new File([blob], `${name}.${o.style === 'photo' ? 'jpg' : 'png'}`, { type: blob.type });
}
