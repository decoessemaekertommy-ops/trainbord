// The progress report of one person over some weeks, as a PDF (A4) to hand over. Only what was really logged; what is
// missing is left out. The library is loaded when somebody makes one.
import { getAppName } from '@/lib/i18n';
import type { PDFFont } from 'pdf-lib';

export type Report = {
  title: string; who: string; period: string; brand: { name: string; logo: string | null; gold: string } | null;
  stats: [string, string][]; word: { head: string; text: string } | null;
  chart: { head: string; sub: string; points: { label: string; y: number }[]; unit: string } | null;
  weeks: { head: string; bars: { label: string; n: number }[] } | null;
  lists: { head: string; rows: [string, string][] }[]; page: string;   // page: "Page {a} of {b}"
};
const W = 595.28, H = 841.89, M = 46, FOOT = 44;
const plain = (s: string) => s.replace(/[\u00a0\u202f\u2009]/g, ' ').replace(/→/g, '>').replace(/−/g, '-').replace(/[\u2018\u2019]/g, "'");

export async function reportPdf(r: Report): Promise<Uint8Array> {
  const { PDFDocument, StandardFonts, rgb } = await import('pdf-lib');
  const doc = await PDFDocument.create();
  const [text, bold, serif] = await Promise.all([StandardFonts.Helvetica, StandardFonts.HelveticaBold, StandardFonts.TimesRoman].map((f) => doc.embedFont(f)));
  const hex = (h: string) => rgb(...([1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255) as [number, number, number]));
  const ink = rgb(0.04, 0.04, 0.04), muted = rgb(0.42, 0.4, 0.37), line = rgb(0.87, 0.85, 0.81), gold = hex(r.brand?.gold ?? '#B89968'), cream = rgb(0.96, 0.95, 0.92), white = rgb(1, 1, 1);
  doc.setTitle(plain(`${r.title} ${r.who}`)); doc.setAuthor(r.brand?.name || 'Trainbord'); doc.setCreator('Trainbord');
  const ok = (c: string) => { try { text.encodeText(c); return true; } catch { return false; } };
  const safe = (s: string) => [...plain(s)].filter((c) => c === '\n' || ok(c)).join('');
  const wrap = (s: string, f: PDFFont, size: number, width: number) => safe(s).split('\n').flatMap((par) => {
    const out: string[] = []; let now = '';
    for (const w of par.split(/\s+/).filter(Boolean)) { const n = now ? `${now} ${w}` : w; if (now && f.widthOfTextAtSize(n, size) > width) { out.push(now); now = w; } else now = n; }
    return [...out, now];
  });
  let page = doc.addPage([W, H]), y = H;
  const put = (s: string, x: number, at: number, f: PDFFont, size: number, color = ink) => page.drawText(safe(s).replace(/\n/g, ' '), { x, y: at, font: f, size, color });
  const right = (s: string, x: number, at: number, f: PDFFont, size: number, color = ink) => put(s, x - f.widthOfTextAtSize(safe(s).replace(/\n/g, ' '), size), at, f, size, color);
  const room = (h: number) => { if (y - h < FOOT + 10) { page = doc.addPage([W, H]); y = H - M; } };
  const head = (s: string, extra = 40) => { room(44 + extra); y -= 38; put(s, M, y, serif, 19); y -= 8; };

  page.drawRectangle({ x: 0, y: H - 176, width: W, height: 176, color: ink });
  let mx = M;
  if (r.brand?.logo) try {
    const png = r.brand.logo.startsWith('data:image/png'), jpg = r.brand.logo.startsWith('data:image/jpeg');
    if (png || jpg) { const img = png ? await doc.embedPng(r.brand.logo) : await doc.embedJpg(r.brand.logo), k = Math.min(30 / img.height, 110 / img.width); page.drawImage(img, { x: M, y: H - 64, width: img.width * k, height: img.height * k }); mx += img.width * k + 12; }
  } catch { /* a picture this library cannot read: the name alone */ }
  if (mx === M && !r.brand) { page.drawRectangle({ x: M, y: H - 60, width: 24, height: 24, borderColor: gold, borderWidth: 0.8 }); page.drawSvgPath('M6 7h12M6 4.5v5M18 4.5v5M3.5 5.75v2.5M20.5 5.75v2.5M12 7v13', { x: M + 4, y: H - 40, scale: 0.67, borderColor: gold, borderWidth: 1.5 }); mx += 34; }
  put(r.brand?.name || 'Trainbord', mx, H - 54, serif, 17, white);
  put(r.title, M, H - 118, serif, 32, white); put(r.who, M, H - 142, bold, 12, gold); put(r.period, M, H - 158, text, 10, rgb(0.8, 0.78, 0.74));
  y = H - 176;

  const col = (W - 2 * M) / r.stats.length; y -= 48;
  r.stats.forEach(([v, l], i) => { put(v, M + i * col, y, serif, 25); wrap(l, text, 9, col - 10).slice(0, 2).forEach((t, k) => put(t, M + i * col, y - 15 - k * 11, text, 9, muted)); });
  y -= 34;
  if (r.word) {
    const l = wrap(r.word.text, text, 11, W - 2 * M - 32), h = l.length * 15.5 + 38; room(h + 14); y -= 14;
    if (h < H - 2 * M) { page.drawRectangle({ x: M, y: y - h, width: W - 2 * M, height: h, color: cream }); page.drawRectangle({ x: M, y: y - h, width: 2.5, height: h, color: gold }); }
    put(r.word.head, M + 16, y - 19, bold, 10, muted); l.forEach((t, i) => put(t, M + 16, y - 36 - i * 15.5, text, 11)); y -= h;
  }
  if (r.weeks && r.weeks.bars.some((b) => b.n)) {
    head(r.weeks.head, 110); const h = 84, top = Math.max(...r.weeks.bars.map((b) => b.n)), step = (W - 2 * M) / r.weeks.bars.length, base = y - h - 12;
    r.weeks.bars.forEach((b, i) => {
      const bh = (b.n / top) * (h - 14), x = M + i * step + step * 0.2, w = step * 0.6;
      if (b.n) { page.drawRectangle({ x, y: base, width: w, height: bh, color: ink }); const s = String(b.n); put(s, x + (w - text.widthOfTextAtSize(s, 8.5)) / 2, base + bh + 4, text, 8.5); }
      if (r.weeks!.bars.length <= 12 || i % 2 === 0) put(b.label, x + (w - text.widthOfTextAtSize(safe(b.label), 7.5)) / 2, base - 11, text, 7.5, muted);
    });
    page.drawLine({ start: { x: M, y: base }, end: { x: W - M, y: base }, thickness: 0.6, color: line }); y = base - 16;
  }
  if (r.chart && r.chart.points.length > 1) {
    head(r.chart.head, 150); put(r.chart.sub, M, y - 6, text, 9, muted); y -= 14;
    const p = r.chart.points, h = 110, lo = Math.min(...p.map((q) => q.y)), hi = Math.max(...p.map((q) => q.y)), pad = Math.max(1, (hi - lo) * 0.15), base = y - h - 8;
    const X = (i: number) => M + 6 + (i / (p.length - 1)) * (W - 2 * M - 12), Y = (v: number) => base + ((v - lo + pad) / (hi - lo + 2 * pad)) * h;
    page.drawLine({ start: { x: M, y: base }, end: { x: W - M, y: base }, thickness: 0.6, color: line });
    for (let i = 1; i < p.length; i++) page.drawLine({ start: { x: X(i - 1), y: Y(p[i - 1].y) }, end: { x: X(i), y: Y(p[i].y) }, thickness: 1.6, color: gold });
    p.forEach((q, i) => page.drawCircle({ x: X(i), y: Y(q.y), size: i && i < p.length - 1 ? 1.8 : 3, color: i && i < p.length - 1 ? gold : ink }));
    const val = (v: number) => `${String(Math.round(v * 10) / 10)} ${r.chart!.unit}`;
    put(val(p[0].y), X(0), Y(p[0].y) + 8, bold, 9.5); right(val(p[p.length - 1].y), X(p.length - 1), Y(p[p.length - 1].y) + 8, bold, 9.5);
    put(p[0].label, M, base - 12, text, 8, muted); right(p[p.length - 1].label, W - M, base - 12, text, 8, muted); y = base - 16;
  }
  for (const l of r.lists) {
    if (!l.rows.length) continue;
    head(l.head, 24);
    for (const [a, b] of l.rows) {
      const right2 = safe(b), rw = bold.widthOfTextAtSize(right2, 10.5), left = wrap(a, text, 10.5, W - 2 * M - rw - 16), h = left.length * 14 + 9;
      room(h); left.forEach((t, i) => put(t, M, y - 15 - i * 14, text, 10.5)); right(b, W - M, y - 15, bold, 10.5); y -= h;
      page.drawLine({ start: { x: M, y }, end: { x: W - M, y }, thickness: 0.5, color: line });
    }
  }
  const pages = doc.getPages();
  pages.forEach((pg, i) => { page = pg; put(r.brand && r.brand.name !== getAppName() ? `${r.brand.name} · ${getAppName()}` : getAppName(), M, FOOT - 18, text, 8, muted); right(r.page.replace('{a}', String(i + 1)).replace('{b}', String(pages.length)), W - M, FOOT - 18, text, 8, muted); });
  return doc.save();
}
