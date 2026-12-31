'use client';
// The page to show a coach or a gym what Trainbord does. The pictures are the real app with made-up clients.
import Link from 'next/link';
import { PageBack } from '@/components/back-button';
import { LanguagePicker } from '@/components/language-picker';
import { Logo } from '@/components/logo';
import { useT } from '@/lib/i18n';
import { basePath } from '@/lib/supabase';

const wrap = 'mx-auto w-full max-w-[1200px] px-5 sm:px-8', START = '/login?mode=signup&as=trainer';
const shot = (n: string) => `${basePath}/photos/coach-${n}.webp`;
/* eslint-disable @next/next/no-img-element -- fixed screenshots, already the right size */

export function Coaches() {
  const tx = useT();
  const part = (title: string, text: string, img: string, flip: boolean) => (
    <section className="border-t border-line py-12 lg:py-20">
      <div className={`${wrap} grid items-center gap-8 lg:grid-cols-2 lg:gap-16`}>
        <div className={flip ? 'lg:order-2' : ''}><h2 className="text-[clamp(30px,4vw,48px)] leading-tight">{title}</h2><p className="mt-4 max-w-[34rem] text-lg text-muted">{text}</p></div>
        <Phone src={shot(img)} alt={title} />
      </div>
    </section>
  );
  return (
    <>
      <header className="sticky top-0 z-40 border-b border-line bg-ground/85 pt-[env(safe-area-inset-top)] backdrop-blur">
        <nav className={`${wrap} flex h-16 items-center justify-between gap-3`} aria-label={tx('Main')}>
          <span className="flex items-center gap-1"><PageBack /><Link href="/" className="max-[359px]:hidden" aria-label={tx('Trainbord home')}><Logo size={30} /></Link></span>
          <span className="flex items-center gap-2"><LanguagePicker compact /><Link href="/login" className="px-2 text-[15px] text-muted hover:text-ink">{tx('Sign in')}</Link></span>
        </nav>
      </header>
      <main id="main">
        <section data-theme="dark" className="overflow-hidden bg-ground text-ink">
          <div className={`${wrap} grid items-center gap-10 py-12 lg:grid-cols-2 lg:py-20`}>
            <div><h1 className="text-[clamp(44px,6vw,76px)] leading-[1.02]">{tx('All your clients, one app')}</h1>
              <p className="mt-5 max-w-[32rem] text-lg text-muted">{tx('Plan trainings, see how it goes and keep in touch. Your clients follow everything on their phone.')}</p>
              <Link href={START} className="btn btn-primary mt-8 min-h-12">{tx('Make a free coach account')}</Link>
              <p className="mt-3 text-sm text-muted">{tx('Free to use right now. No card needed.')}</p></div>
            <div className="flex justify-center gap-4 max-lg:-mb-24 lg:-mb-32"><Phone src={shot('home')} alt="" /><div className="max-sm:hidden lg:mt-16"><Phone src={shot('client')} alt="" /></div></div>
          </div>
        </section>
        <div className="relative bg-ground">
          {part(tx('On Monday you see who needs you'), tx('Who trained well, who went quiet and who reported pain. With a message ready for each of them: you read it, change it and send it.'), 'week', false)}
          {part(tx('A training in a minute'), tx("Personal, duo or group: choose the time, the goal and the equipment you have. You change what you like and put it in your client's calendar."), 'generator', true)}
          {part(tx('Your client knows what to do'), tx('Every exercise with sets, reps and weights. They tick it off, film a set for your feedback and tell how it felt.'), 'workout', false)}
          {part(tx('Your name on top'), tx('Your logo and your colour for all your clients. If you want, Trainbord disappears from the top of the app and from what they share.'), 'brand', true)}
        </div>
        <section className="border-t border-line bg-surface py-12 lg:py-20"><div className={wrap}>
          <h2 className="text-[clamp(30px,4vw,48px)]">{tx('This is how you start')}</h2>
          <ol className="mt-6 grid gap-6 md:grid-cols-3">{([['Make your account', 'Two minutes, with your e-mail address.'], ['Add a client', 'Send them your link, or add them yourself.'], ['Plan the first training', 'From a ready-made program, the generator or your own.']] as const).map(([a, b], i) => (
            <li key={a} className="border-t-2 border-gold pt-4"><span className="font-display text-[34px] leading-none text-gold-ink">{i + 1}</span><p className="mt-2 text-lg font-semibold">{tx(a)}</p><p className="text-muted">{tx(b)}</p></li>))}</ol>
          <p className="mt-8 text-sm text-muted">{tx("Your clients' data stay with your company and are kept in the European Union.")} <Link href="/privacy" className="underline underline-offset-4">{tx('Privacy')}</Link></p>
        </div></section>
        <section data-theme="dark" className="bg-ground py-12 text-ink lg:py-20"><div className={`${wrap} flex flex-wrap items-end justify-between gap-8`}>
          <h2 className="max-w-[12ch] text-[clamp(36px,6vw,72px)] leading-tight">{tx('Try it with one client')}</h2><Link href={START} className="btn btn-primary min-h-12">{tx('Make a free coach account')}</Link></div></section>
      </main>
      <p className={`${wrap} py-8 text-sm text-muted`}>{tx('Example with made-up clients')}.</p>
    </>
  );
}

const Phone = ({ src, alt }: { src: string; alt: string }) => (
  <span className="mx-auto block w-[min(290px,72vw)] shrink-0 overflow-hidden rounded-[36px] border-[7px] border-[#1c1c1a] bg-[#111] shadow-[0_30px_70px_-35px_rgba(0,0,0,.6)]"><img src={src} alt={alt} width={585} height={1266} loading="lazy" className="block h-auto w-full" /></span>
);
