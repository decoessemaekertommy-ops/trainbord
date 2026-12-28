/* Trainbord service worker: app-bestanden lokaal bewaren zodat de app ook zonder verbinding opent.
   Gegevens (Supabase) gaan hier niet door: die bewaart de app zelf, met een wachtrij voor offline wijzigingen. */
const V='captcha-2026-12',SHELL='tb-shell-'+V,MEDIA='tb-media-v1';
const PRE=['./','index.html','supabase.js','oefeningen.json','manifest.webmanifest','fonts/fonts.css',
  'fonts/barlow-latin-400-normal.woff2','fonts/barlow-latin-500-normal.woff2','fonts/barlow-latin-600-normal.woff2','fonts/barlow-latin-700-normal.woff2',
  'fonts/barlow-condensed-latin-700-normal.woff2','fonts/barlow-condensed-latin-800-normal.woff2',
  'icons/icon-192.png','icons/icon-512.png','icons/apple-touch-icon.png','icons/favicon-32.png','privacy.html','licenties.html'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(SHELL).then(c=>c.addAll(PRE.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('tb-shell-')&&k!==SHELL).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
const timeout=(p,ms)=>new Promise((res,rej)=>{const t=setTimeout(()=>rej(new Error('timeout')),ms);p.then(r=>{clearTimeout(t);res(r)},e=>{clearTimeout(t);rej(e)})});
async function trim(c,max){const ks=await c.keys();for(let i=0;i<ks.length-max;i++)await c.delete(ks[i])}
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);if(r.method!=='GET'||u.origin!==location.origin||u.pathname.includes('/v2/'))return;/* v2 is een aparte app */
  /* pagina: eerst het netwerk (nieuwste versie), anders de bewaarde */
  if(r.mode==='navigate'){e.respondWith((async()=>{const c=await caches.open(SHELL);
      try{const n=await timeout(fetch(r),4000);if(n.ok&&(u.pathname.endsWith('/')||u.pathname.endsWith('index.html')))c.put('index.html',n.clone());return n}
      catch(x){return (await c.match(u.pathname.endsWith('.html')&&!u.pathname.endsWith('index.html')?r:'index.html'))||(await c.match('./'))||Response.error()}})());return}
  /* foto's, video's, 3D: eerst lokaal, anders ophalen en bewaren (met een maximum) */
  if(/\/(ph|vid|data3d|vendor)\//.test(u.pathname)){e.respondWith((async()=>{const c=await caches.open(MEDIA),h=await c.match(r);if(h)return h;
      const n=await fetch(r);if(n.ok&&n.status===200){c.put(r,n.clone());trim(c,600)}return n})());return}
  /* app-bestanden: meteen uit de bewaarde versie, en op de achtergrond vernieuwen */
  e.respondWith((async()=>{const c=await caches.open(SHELL),h=await c.match(r);
    const f=fetch(r).then(n=>{if(n.ok&&n.status===200)c.put(r,n.clone());return n}).catch(()=>null);
    return h||(await f)||Response.error()})())});
