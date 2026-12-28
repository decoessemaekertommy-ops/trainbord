// Trainbord service worker.
// 1. Reminders: shows reminders sent by the server and opens the right page when tapped.
// 2. Without signal: keeps the app's pages and files on this device. Pages are fetched fresh when there is a
//    connection (network first) and come from the device when there is none; the files they use have a unique
//    name per version, so those are taken from the device first. Data (Supabase) is never cached here.
const PAGES = 'tb-pages-v1';
const FILES = 'tb-files-v1';
const MAX_FILES = 400;

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('tb-') && k !== PAGES && k !== FILES) await caches.delete(k);
  await self.clients.claim();
})()));

const scopePath = () => new URL(self.registration.scope).pathname;   // '/' on trainbord.github.io
// one copy per page: /app/workout/?id=… and /app/workout/ are the same page
const pageKey = (url) => {
  const u = new URL(url);
  let p = u.pathname;
  if (!p.endsWith('/') && !/\.[a-z0-9]+$/i.test(p)) p += '/';
  return u.origin + p;
};
const isFile = (p) => p.includes('/_next/static/') || p.includes('/photos/') || /\.(?:woff2?|png|webp|jpg|svg|ico|webmanifest)$/i.test(p);

async function trim() {
  const c = await caches.open(FILES);
  const keys = await c.keys();
  for (const k of keys.slice(0, Math.max(0, keys.length - MAX_FILES))) await c.delete(k);
}

async function networkFirst(req, key) {
  const c = await caches.open(PAGES);
  try {
    const res = await fetch(req);
    if (res.ok) await c.put(key, res.clone());
    return res;
  } catch (err) {
    const hit = (await c.match(key)) || (req.mode === 'navigate' ? await c.match(self.location.origin + scopePath() + 'app/') : null);
    if (hit) return hit;
    throw err;
  }
}

async function cacheFirst(req) {
  const c = await caches.open(FILES);
  const hit = await c.match(req, { ignoreSearch: true });
  // photos keep their name when replaced: show the copy at once and fetch the new one for next time
  if (hit && req.url.includes('/photos/')) { fetch(req).then((r) => { if (r.ok) c.put(req, r); }).catch(() => {}); return hit; }
  if (hit) return hit;
  const res = await fetch(req);
  if (res.ok) { await c.put(req, res.clone()); }
  return res;
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin || !url.pathname.startsWith(scopePath())) return;
  if (isFile(url.pathname)) return e.respondWith(cacheFirst(req));
  // pages, and the small .txt files the app loads when moving between pages
  if (req.mode === 'navigate' || url.pathname.endsWith('.txt')) {
    const key = req.mode === 'navigate' ? pageKey(req.url) : url.origin + url.pathname;
    return e.respondWith(networkFirst(req, key));
  }
});

// keep the main screens and the files they need, so they open the first time without signal too
self.addEventListener('message', (e) => {
  if (!e.data || e.data.type !== 'warm') return;
  const base = self.location.origin + scopePath().replace(/\/$/, '');
  e.waitUntil((async () => {
    const pages = await caches.open(PAGES), files = await caches.open(FILES);
    for (const p of e.data.pages || []) {
      try {
        const url = base + p;
        const res = await fetch(url, { cache: 'no-cache' });
        if (!res.ok) continue;
        const html = await res.clone().text();
        await pages.put(pageKey(url), res);
        const txt = await fetch(url + 'index.txt', { cache: 'no-cache' }).catch(() => null);
        if (txt && txt.ok) await pages.put(new URL(url + 'index.txt').href, txt);
        const refs = [...new Set([...html.matchAll(/(?:src|href)="([^"]*\/_next\/static\/[^"]+)"/g)].map((m) => new URL(m[1].replace(/&amp;/g, '&'), url).href))];
        for (const r of refs) if (!(await files.match(r, { ignoreSearch: true }))) { const f = await fetch(r).catch(() => null); if (f && f.ok) await files.put(r, f); }
      } catch { /* this page later, on a visit */ }
    }
    await trim();
  })());
});

self.addEventListener('push', (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch { d = { body: e.data && e.data.text() }; }
  const base = self.registration.scope.replace(/\/$/, '');
  e.waitUntil(self.registration.showNotification(d.title || 'Trainbord', {
    body: d.body || '', tag: d.tag || 'trainbord', data: { url: d.url || base + '/app/' },
    icon: base + '/icon-192.png', badge: base + '/badge-96.png',
  }));
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  // the server writes addresses the way they were before the move (/trainbord/v2/app/…): put them under this app's own address
  const to = new URL(e.notification.data && e.notification.data.url || 'app/', self.registration.scope);
  const url = new URL(to.pathname.replace(/^\/trainbord\/v2(?=\/|$)/, '').replace(scopePath(), '/').replace(/^\/+/, '') + to.search + to.hash, self.registration.scope).href;
  e.waitUntil((async () => {
    const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const open = wins.find((w) => w.url.startsWith(self.registration.scope));
    if (open) { await open.focus(); return open.navigate(url); }
    return self.clients.openWindow(url);
  })());
});
