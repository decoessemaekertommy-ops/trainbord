// "Are you a robot?" before signing in, signing up and asking for a mail (Cloudflare Turnstile). Supabase checks the token on the
// server; the secret key is only there. Most people see nothing: a box to tick appears only when Cloudflare is not sure.
import { getLang } from '@/lib/i18n';

const SITE_KEY = '0x4AAAAAAHFoVA208xKVWxJs';   // the public half, made for this site's address only
const SRC = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
type Turnstile = { render: (el: HTMLElement, o: Record<string, unknown>) => string; remove: (id: string) => void };
declare global { interface Window { turnstile?: Turnstile } }

let script: Promise<void> | null = null;
/** Loads the check ahead of time, so pressing the button does not have to wait for it. */
export function loadCaptcha(): Promise<void> {
  script ??= new Promise<void>((ok, no) => {
    if (window.turnstile) return ok();
    const s = document.createElement('script');
    s.src = SRC; s.async = true; s.onload = () => ok(); s.onerror = () => { script = null; s.remove(); no(new Error('captcha')); };
    document.head.appendChild(s);
  });
  return script;
}

/** A token for one request, shown in `box` when a person has to tick it. Undefined when the check could not run: the server then decides. */
export async function captchaToken(box: HTMLElement | null): Promise<string | undefined> {
  if (!box) return undefined;
  let timer: ReturnType<typeof setTimeout> | undefined, id = '';
  const wait = (ms: number, then: () => void) => { clearTimeout(timer); timer = setTimeout(then, ms); };
  try {
    return await new Promise<string | undefined>((done) => {
      wait(12000, () => done(undefined));                        // blocked or very slow
      loadCaptcha().then(() => {
        id = window.turnstile!.render(box, {
          sitekey: SITE_KEY, appearance: 'interaction-only', size: 'flexible', language: getLang(),
          theme: document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light',
          callback: (token: string) => done(token), 'error-callback': () => { done(undefined); return true; },
          'before-interactive-callback': () => { wait(120000, () => done(undefined)); box.scrollIntoView({ block: 'center', behavior: 'smooth' }); },
          'unsupported-callback': () => done(undefined), 'timeout-callback': () => done(undefined),
        });
      }).catch(() => done(undefined));
    });
  } finally {
    clearTimeout(timer);
    if (id) try { window.turnstile?.remove(id); } catch { /* already gone */ }
  }
}

/** What to say when the server did not accept the check. */
export const captchaFailed = (e: { code?: string; message?: string } | null) => !!e && (e.code === 'captcha_failed' || /captcha/i.test(e.message ?? ''));
export const CAPTCHA_MSG = 'The check that you are not a robot did not work. Try again, or switch off your ad blocker for this page.';
