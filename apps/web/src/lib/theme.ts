// Light or dark: the person's choice, kept on this device. Applied before the first paint by the script in the
// root layout (THEME_SCRIPT), so a page never flashes the other theme; changed in Settings → Appearance.
export type ThemeChoice = 'light' | 'dark' | 'system';
export const THEME_KEY = 'trainbord.theme';
const GROUND = { light: '#FAF9F6', dark: '#0B0B0B' }, BAR = '#111111';   // in the phone app the top bar is always dark

/** Runs inline in <head>, before the body is painted. Kept tiny and dependency-free on purpose. */
export const THEME_SCRIPT = `(function(){try{var c=localStorage.getItem('${THEME_KEY}')||'light';var d=c==='dark'||(c==='system'&&matchMedia('(prefers-color-scheme: dark)').matches);var t=d?'dark':'light';document.documentElement.dataset.theme=t;var a=/TrainbordApp|Capacitor/.test(navigator.userAgent)||!!window.Capacitor||navigator.standalone===true||matchMedia('(display-mode: standalone)').matches;if(a)document.documentElement.dataset.app='';var m=document.querySelector('meta[name="theme-color"]');if(m)m.setAttribute('content',a?'${BAR}':t==='dark'?'${GROUND.dark}':'${GROUND.light}')}catch(e){}})();`;

/** Nobody may show the app inside their own site to trick people into clicking (GitHub Pages cannot send the header for it). */
export const FRAME_SCRIPT = `(function(){if(self===top)return;try{if(top.location.origin===location.origin)return}catch(e){}document.documentElement.style.display='none'})();`;

export function readTheme(): ThemeChoice {
  try { const c = localStorage.getItem(THEME_KEY); return c === 'dark' || c === 'system' ? c : 'light'; } catch { return 'light'; }
}

export function applyTheme(choice: ThemeChoice) {
  const dark = choice === 'dark' || (choice === 'system' && matchMedia('(prefers-color-scheme: dark)').matches);
  const t = dark ? 'dark' : 'light';
  document.documentElement.dataset.theme = t;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', 'app' in document.documentElement.dataset ? BAR : GROUND[t]);
}

export function setTheme(choice: ThemeChoice) {
  try { localStorage.setItem(THEME_KEY, choice); } catch { /* private mode: this visit only */ }
  applyTheme(choice);
}
