import { chromium } from 'playwright';
import { readFileSync, existsSync, statSync, writeFileSync } from 'node:fs';
const ROOT = '/home/claude/trainbord';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const pg = await b.newPage();
pg.on('console', (m) => m.type()==='error' && console.log('CONSOLE', m.text().slice(0,200)));
pg.on('pageerror', (e) => console.log('ERR', e.message));
await pg.route('http://localhost:3302/**', (r) => {
  let f = ROOT + decodeURIComponent(new URL(r.request().url()).pathname);
  if (existsSync(f) && statSync(f).isDirectory()) f += '/index.html';
  if (!existsSync(f)) return r.fulfill({ status: 404, body: 'nf' });
  let body = readFileSync(f);
  if (f.endsWith('index.html')) { const t = body.toString(); const k = t.indexOf('const EXP='); const e = t.indexOf('\n', k);
    body = t.slice(0, e + 1) + 'window.__dump=()=>({ready:EXREADY,EX,CDX,WU2,GAMES2,CD,DOEL,SPACE,FORM,MAT,LAD,INJN,FOC,MODES});\n' + t.slice(e + 1); }
  return r.fulfill({ body, contentType: f.endsWith('.html') ? 'text/html' : f.endsWith('.json') ? 'application/json' : 'text/javascript' });
});
await pg.route(/supabase\.co|googleapis|gstatic|cdn/, (r) => r.abort());
await pg.goto('http://localhost:3302/index.html?embed=1#pt'); await pg.waitForTimeout(4000);

const data = await pg.evaluate(`(() => { const { ready: EXREADY, EX, CDX, WU2, GAMES2, CD, DOEL, SPACE, FORM, MAT, LAD, INJN, FOC, MODES } = window.__dump();
  const strip = (e) => ({ n: e.n, en: e.en, c: e.c, m: e.m, t: e.t, f: e.f, e: e.e, h: e.h, q: e.q, x: e.x, lvl: e.lvl, mu: e.mu, mu2: e.mu2, fo: e.fo, g: e.g, mc: e.mc, img: e.img, own: e.imp ? 0 : 1 });
  return { ready: EXREADY, EX: EX.map(strip), CDX: CDX.map(strip), WU2, GAMES2, CD, DOEL, SPACE, FORM, MAT, LAD, INJN,
    FOC: Object.fromEntries(Object.entries(FOC).map(([k, v]) => [k, { ...v, extra: v.extra ? v.extra.source : undefined, pref: v.pref ? v.pref.source : undefined }])),
    MODES };
})()`);
writeFileSync('/tmp/gen/legacy.json', JSON.stringify(data));
console.log('ready', data.ready, 'EX', data.EX.length, 'CDX', data.CDX.length, 'WU2', data.WU2.length, 'GAMES2', data.GAMES2.length, 'FOC', Object.keys(data.FOC).join(','));
await b.close();
