// A picture to share (1080 × 1920, the size of a story): black, champagne and the serif of the app. Drawn on this device;
// nothing is uploaded. Only what the person did is on it: no name, no body weight, no pain.
export type ShareCard = {
  over: string; title: string;                        // small line above, and the title
  big: { value: string; label: string } | null;
  stats: [string, string][];                          // value, label: up to three
  lines: { head: string; items: string[] } | null;    // records, or the best of the year
  foot: string; brand?: { name: string; logo: string | null } | null; gold?: string;
};
const W = 1080, H = 1920, M = 96;

const load = (src: string) => new Promise<HTMLImageElement | null>((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });

export async function drawCard(c: ShareCard, bella: SVGSVGElement | null): Promise<File> {
  const css = getComputedStyle(document.documentElement), serif = `${css.getPropertyValue('--font-serif') || ''}, Georgia, serif`.replace(/^, /, ''), sans = `${css.getPropertyValue('--font-text') || ''}, system-ui, sans-serif`.replace(/^, /, '');
  await Promise.all([document.fonts.load(`400 100px ${serif}`), document.fonts.load(`500 40px ${sans}`)]).catch(() => { /* the fallback fonts then */ });
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const x = cv.getContext('2d')!, gold = c.gold ?? '#C5A267', cream = '#F5F4F0', soft = '#A19F99';
  x.fillStyle = '#0B0B0B'; x.fillRect(0, 0, W, H);
  const light = x.createRadialGradient(W / 2, -160, 60, W / 2, -160, 1150);   // lit from above, like the dark panels in the app
  light.addColorStop(0, `${gold}55`); light.addColorStop(1, `${gold}00`); x.fillStyle = light; x.fillRect(0, 0, W, H);
  x.strokeStyle = `${gold}80`; x.lineWidth = 2; x.beginPath(); x.roundRect(44, 44, W - 88, H - 88, 36); x.stroke();

  const put = (s: string, px: number, py: number, font: string, color: string, align: CanvasTextAlign = 'left') => { x.font = font; x.fillStyle = color; x.textAlign = align; x.fillText(s, px, py); };
  /** The largest size at which it fits on one line. */
  const fit = (s: string, weight: number, fam: string, size: number, width: number, min = 40) => { let z = size; for (; z > min; z -= 4) { x.font = `${weight} ${z}px ${fam}`; if (x.measureText(s).width <= width) break; } return z; };
  const wrap = (s: string, font: string, width: number, max: number) => {
    x.font = font; const out: string[] = []; let now = '';
    for (const w of s.split(/\s+/)) { const n = now ? `${now} ${w}` : w; if (now && x.measureText(n).width > width) { out.push(now); now = w; } else now = n; }
    if (now) out.push(now);
    if (out.length <= max) return out;
    const cut = out.slice(0, max); let l = cut[max - 1]; while (l && x.measureText(`${l}…`).width > width) l = l.slice(0, -1); cut[max - 1] = `${l.trimEnd()}…`; return cut;
  };

  // the mark: Trainbord, or the company with Trainbord small at the bottom
  const logo = c.brand?.logo ? await load(c.brand.logo) : null;
  let tx = M;
  if (logo) { const h = 84, w = Math.min(300, (logo.width / logo.height) * h), hh = (logo.height / logo.width) * w; x.drawImage(logo, M, 118 + (h - hh) / 2, w, hh); tx = M + w + 26; }
  else {
    x.strokeStyle = gold; x.lineWidth = 2.5; x.beginPath(); x.roundRect(M, 118, 84, 84, 22); x.stroke();
    x.save(); x.translate(M + 18, 136); x.scale(2, 2); x.lineWidth = 1.5; x.lineCap = 'round'; x.stroke(new Path2D('M6 7h12M6 4.5v5M18 4.5v5M3.5 5.75v2.5M20.5 5.75v2.5M12 7v13')); x.restore();
    tx = M + 110;
  }
  const mark = c.brand?.name || 'Trainbord';
  put(mark, tx, 179, `400 ${fit(mark, 400, serif, 58, W - M - tx, 30)}px ${serif}`, cream);

  let y = 360;
  put(c.over, M, y, `500 36px ${sans}`, soft); y += 100;
  for (const l of wrap(c.title, `400 92px ${serif}`, W - 2 * M, 2)) { put(l, M, y, `400 92px ${serif}`, cream); y += 100; }
  if (c.big) {
    y += 190; const z = fit(c.big.value, 400, serif, 250, W - 2 * M);
    put(c.big.value, M - 6, y, `400 ${z}px ${serif}`, gold); y += 66; put(c.big.label, M, y, `500 40px ${sans}`, cream);
  }
  y += 70; x.strokeStyle = '#2A2A28'; x.lineWidth = 2; x.beginPath(); x.moveTo(M, y); x.lineTo(W - M, y); x.stroke();
  y += 104; const col = (W - 2 * M) / Math.max(1, c.stats.length);
  c.stats.forEach(([v, l], i) => { put(v, M + i * col, y, `450 ${fit(v, 450, sans, 72, col - 24)}px ${sans}`, cream); put(l, M + i * col, y + 48, `500 ${fit(l, 500, sans, 32, col - 20, 20)}px ${sans}`, soft); });
  y += 150;
  if (c.lines) {
    put(c.lines.head, M, y, `400 50px ${serif}`, gold); y += 62;
    for (const it of c.lines.items.slice(0, 3)) { put(wrap(it, `500 38px ${sans}`, W - 2 * M - 40, 1)[0], M, y, `500 38px ${sans}`, cream); y += 56; }
  }
  if (bella) {
    const svg = bella.cloneNode(true) as SVGSVGElement; svg.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); svg.setAttribute('width', '464'); svg.setAttribute('height', '504');
    const img = await load(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(svg))}`);
    if (img) { const h = Math.min(c.lines ? 400 : 560, H - 130 - Math.max(y, c.lines ? 1370 : 1200)), w = h * 0.92; x.drawImage(img, W - M - w + 20, H - 120 - h, w, h); }
  }
  put(c.foot, M, H - 130, `500 34px ${sans}`, soft);
  const blob = await new Promise<Blob>((ok, no) => cv.toBlob((b) => (b ? ok(b) : no(new Error('no image'))), 'image/png'));
  return new File([blob], 'Trainbord.png', { type: 'image/png' });
}
