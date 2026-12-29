// Draws a program as a PDF (A4). Only drawing: the texts come in translated (lib/program-download.ts).
// The library is loaded when somebody downloads, not with the app.
import { getAppName } from '@/lib/i18n';
import type { PDFFont, PDFPage } from 'pdf-lib';

export type PdfRow = { mark: string; name: string; amount: string; rest: string; extra: string; note: string; write: boolean };
export type PdfWorkout = { title: string; meta: string; note: string; rows: PdfRow[]; lines: string[]; write: boolean };   // write: an empty column for the weights, filled in at the exercises with repetitions
export type PdfWeek = { title: string; sub: string; workouts: PdfWorkout[] };
export type PdfProgram = { title: string; meta: string; who: string; about: string[]; phases: string[]; notice: string; weeks: PdfWeek[];
  words: { exercise: string; amount: string; rest: string; extra: string; kg: string; page: string } };   // page: "Page {a} of {b}"

const W = 595.28, H = 841.89, M = 42, FOOT = 40;
/** Signs outside the built-in fonts, written another way. */
const plain = (s: string) => s.replace(/[\u00a0\u202f\u2009]/g, ' ').replace(/\u00ad/g, '').replace(/≥/g, 'min. ').replace(/≤/g, 'max. ').replace(/→/g, '>').replace(/′/g, "'").replace(/″/g, '"').replace(/−/g, '-');

export async function programPdf(p: PdfProgram): Promise<Uint8Array> {
  const { PDFDocument, StandardFonts, rgb } = await import('pdf-lib');
  const doc = await PDFDocument.create();
  const [text, bold, serif] = await Promise.all([StandardFonts.Helvetica, StandardFonts.HelveticaBold, StandardFonts.TimesRoman].map((f) => doc.embedFont(f)));
  const ink = rgb(0.04, 0.04, 0.04), muted = rgb(0.42, 0.4, 0.37), line = rgb(0.87, 0.85, 0.81), gold = rgb(0.72, 0.6, 0.41), cream = rgb(0.96, 0.95, 0.92), white = rgb(1, 1, 1);
  doc.setTitle(plain(p.title)); doc.setAuthor('Trainbord'); doc.setCreator('Trainbord');

  const ok = new Map<string, boolean>();
  const safe = (s: string) => [...plain(s)].filter((c) => { if (c === '\n') return true; if (!ok.has(c)) { try { text.encodeText(c); ok.set(c, true); } catch { ok.set(c, false); } } return ok.get(c); }).join('');
  const wrap = (s: string, font: PDFFont, size: number, width: number): string[] => {
    const out: string[] = [];
    for (const par of safe(s).split('\n')) {
      let now = '';
      for (let word of par.split(/\s+/).filter(Boolean)) {
        while (font.widthOfTextAtSize(word, size) > width && word.length > 1) {   // one long word: cut it
          let n = word.length; while (n > 1 && font.widthOfTextAtSize(word.slice(0, n), size) > width) n--;
          if (now) { out.push(now); now = ''; } out.push(word.slice(0, n)); word = word.slice(n);
        }
        const next = now ? `${now} ${word}` : word;
        if (font.widthOfTextAtSize(next, size) > width) { out.push(now); now = word; } else now = next;
      }
      if (now) out.push(now);
    }
    return out;
  };

  let page: PDFPage = doc.addPage([W, H]), y = H;
  const put = (s: string, x: number, at: number, font: PDFFont, size: number, color = ink) => page.drawText(safe(s).replace(/\n/g, ' '), { x, y: at, font, size, color });
  const rule = (at: number, x1 = M, x2 = W - M, color = line) => page.drawLine({ start: { x: x1, y: at }, end: { x: x2, y: at }, thickness: 0.6, color });
  const next = () => { page = doc.addPage([W, H]); y = H - M; };
  const room = (h: number) => { if (y - h < FOOT + 8) next(); };
  /** Lines of text under each other; y moves along, over the page when needed. */
  const flow = (s: string, x: number, width: number, font: PDFFont, size: number, color = ink, gap = 1.38) => { for (const l of wrap(s, font, size, width)) { room(size * gap); y -= size * gap; put(l, x, y, font, size, color); } };

  // ── the head of the first page ──
  const titles = wrap(p.title, serif, 30, W - 2 * M), head = 92 + titles.length * 34 + (p.meta ? 18 : 0) + (p.who ? 16 : 0);
  page.drawRectangle({ x: 0, y: H - head, width: W, height: head, color: ink });
  const name = getAppName(), plainName = name !== 'Trainbord';   // a company that shows only its own name
  if (!plainName) page.drawRectangle({ x: M, y: H - 58, width: 24, height: 24, borderColor: gold, borderWidth: 0.8 });
  if (!plainName) page.drawSvgPath('M6 7h12M6 4.5v5M18 4.5v5M3.5 5.75v2.5M20.5 5.75v2.5M12 7v13', { x: M + 4, y: H - 38, scale: 0.67, borderColor: gold, borderWidth: 1.5 });
  put(name, plainName ? M : M + 33, H - 51.5, serif, 17, white);
  let ty = H - 100;
  for (const l of titles) { put(l, M, ty, serif, 30, white); ty -= 34; }
  if (p.meta) { put(p.meta, M, ty + 8, text, 11, rgb(0.8, 0.78, 0.74)); ty -= 16; }
  if (p.who) put(p.who, M, ty + 8, text, 11, gold);
  y = H - head - 14;
  for (const a of p.about) { flow(a, M, W - 2 * M, text, 9.5, muted); y -= 6; }
  if (p.phases.length) { y -= 4; for (const f of p.phases) flow(f, M, W - 2 * M, bold, 10); y -= 12; }
  if (p.notice) { const l = wrap(p.notice, text, 9.5, W - 2 * M - 20); room(l.length * 13 + 18); y -= 8; page.drawRectangle({ x: M, y: y - l.length * 13 - 10, width: W - 2 * M, height: l.length * 13 + 14, color: cream }); for (const s of l) { y -= 13; put(s, M + 10, y, text, 9.5); } y -= 12; }

  // ── the weeks ──
  const widths = (w: PdfWorkout) => (w.write ? { amount: 80, rest: 38, extra: 112, kg: 56 } : { amount: 96, rest: 46, extra: 104, kg: 0 });
  type Laid = { row: PdfRow; name: string[]; note: string[]; amount: string[]; extra: string[]; h: number };
  const lay = (w: PdfWorkout): { title: string[]; note: string[]; rows: Laid[]; lines: string[][]; top: number; h: number } => {
    const c = widths(w), nameW = W - 2 * M - 20 - c.amount - c.rest - c.extra - c.kg - 8;
    const title = wrap(w.title, bold, 11.5, W - 2 * M - 150), note = w.note ? wrap(w.note, text, 8.5, W - 2 * M - 20) : [];
    const rows = w.rows.map((row) => {
      const name = wrap(`${row.mark ? `${row.mark}  ` : ''}${row.name}`, bold, 9.5, nameW), hint = row.note ? wrap(row.note, text, 8, W - 2 * M - 20 - c.kg) : [];
      const amount = wrap(row.amount, text, 9.5, c.amount - 6), extra = wrap(row.extra, text, 9, c.extra - 6);
      return { row, name, note: hint, amount, extra, h: Math.max(name.length, amount.length, extra.length) * 12.5 + hint.length * 10.5 + 7 };
    });
    const lines = w.lines.map((l) => wrap(l, text, 8.5, W - 2 * M - 20));
    const top = 10 + title.length * 15 + (note.length ? note.length * 11 + 3 : 0) + (rows.length ? 16 : 0);
    return { title, note, rows, lines, top, h: top + rows.reduce((a, r) => a + r.h, 0) + (lines.length ? lines.flat().length * 11 + 7 : 0) + 6 };
  };
  const heads = (w: PdfWorkout) => {
    if (!w.rows.length) return;
    const c = widths(w), x = M + 10, a = W - M - 10 - c.kg - c.extra - c.rest - c.amount;
    y -= 11; put(p.words.exercise, x, y, text, 8, muted); put(p.words.amount, a, y, text, 8, muted);
    if (w.rows.some((r) => r.rest)) put(p.words.rest, a + c.amount, y, text, 8, muted);
    if (w.rows.some((r) => r.extra)) put(p.words.extra, a + c.amount + c.rest, y, text, 8, muted);
    if (c.kg) put(p.words.kg, a + c.amount + c.rest + c.extra, y, text, 8, muted);
    y -= 5;
  };
  p.weeks.forEach((wk, i) => {
    const laid = wk.workouts.map(lay), first = laid[0];
    // a week starts with its first training on the same page; the first week right under the introduction when it fits
    if (i || y < H * 0.45) { if (y < H - M - 1 && y - 46 - Math.min(first?.h ?? 0, H - 2 * M - 60) < FOOT) next(); else if (i) y -= 16; }
    y -= 26; put(wk.title, M, y, serif, 22);
    if (wk.sub) put(wk.sub, M + serif.widthOfTextAtSize(safe(wk.title), 22) + 10, y + 1, text, 10, muted);
    y -= 10;
    wk.workouts.forEach((w, j) => {
      const L = laid[j], c = widths(w), whole = L.h < H - 2 * M - 40;
      if (whole ? y - L.h < FOOT + 6 : y - L.top - (L.rows[0]?.h ?? 0) < FOOT + 6) next();
      let boxTop = y;
      const box = (to: number) => page.drawRectangle({ x: M, y: to, width: W - 2 * M, height: boxTop - to, borderColor: line, borderWidth: 0.8 });
      y -= 4;
      L.title.forEach((t, k) => { y -= 15; put(t, M + 10, y, bold, 11.5); if (!k && w.meta) put(w.meta, W - M - 10 - text.widthOfTextAtSize(safe(w.meta), 9.5), y, text, 9.5, muted); });
      if (L.note.length) { y -= 3; for (const t of L.note) { y -= 11; put(t, M + 10, y, text, 8.5, muted); } }
      heads(w);
      for (const r of L.rows) {
        if (y - r.h < FOOT + 4) { box(y); next(); boxTop = y; y -= 4; heads(w); }   // only a training longer than a page is cut
        rule(y, M + 10, W - M - 10);
        const a = W - M - 10 - c.kg - c.extra - c.rest - c.amount; let yy = y - 12;
        r.name.forEach((t, k) => put(t, M + 10, yy - k * 12.5, bold, 9.5));
        r.amount.forEach((t, k) => put(t, a, yy - k * 12.5, text, 9.5));
        put(r.row.rest, a + c.amount, yy, text, 9, muted);
        r.extra.forEach((t, k) => put(t, a + c.amount + c.rest, yy - k * 12.5, text, 9, muted));
        if (c.kg && r.row.write) page.drawLine({ start: { x: a + c.amount + c.rest + c.extra, y: yy - 2 }, end: { x: W - M - 10, y: yy - 2 }, thickness: 0.6, color: muted, dashArray: [1.5, 2] });
        yy -= Math.max(r.name.length, r.amount.length, r.extra.length) * 12.5 - 2;
        for (const t of r.note) { put(t, M + 10, yy, text, 8, muted); yy -= 10.5; }
        y -= r.h;
      }
      if (L.lines.length) { rule(y, M + 10, W - M - 10); y -= 2; for (const t of L.lines.flat()) { if (y - 11 < FOOT + 4) { box(y); next(); boxTop = y; } y -= 11; put(t, M + 10, y, text, 8.5, muted); } y -= 5; }
      y -= 4; box(y); y -= 10;
    });
  });

  const pages = doc.getPages();
  pages.forEach((pg, i) => {
    page = pg; rule(FOOT - 6);
    const n = p.words.page.replace('{a}', String(i + 1)).replace('{b}', String(pages.length));
    put(`${getAppName()} · ${p.title}`.slice(0, 90), M, FOOT - 19, text, 8, muted); put(n, W - M - text.widthOfTextAtSize(safe(n), 8), FOOT - 19, text, 8, muted);
  });
  return doc.save();
}
