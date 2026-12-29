'use client';
// "How Trainbord works": a short guide for athletes and for coaches, step by step. Opening it ticks the
// matching step on the home screen. Kept short on purpose: one idea per step, the button that does it named.
import { useBrand } from '@/lib/brand';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { markGuideRead } from '@/components/getting-started';
import { askBella } from '@/components/bella';
import { BellaFigure } from '@/components/bella-figure';
import { HowVideo } from '@/components/how-video';
import { useT } from '@/lib/i18n';
import { useAlone } from '@/lib/my-coaches';
import { useRole } from '@/lib/role';

type Part = { id: string; title: string; steps: string[]; link?: { href: string; label: string } };

const ATHLETE: Part[] = [
  { id: 'setup', title: 'Set up in 3 minutes', steps: [
    'Choose your language in Settings: Nederlands, English or Français.',
    'With a coach: open the link they sent you, or enter their code in Settings, under Gyms & coaches. You do the intake together with your coach, so there is nothing to fill in here.',
    'On your own: fill in the intake on your home screen (your sports, goal, training days, equipment and a short health check). Then choose a program under Programs.',
  ] },
  { id: 'week', title: 'Your week', link: { href: '/app/calendar', label: 'Open my calendar' }, steps: [
    'Home shows what is on today and what comes next.',
    'The calendar shows your whole week. Tap a session to open it, or change its time when your day changes.',
    'Missed a session? Home asks what you want: catch up, skip it, or move your program a week later.',
  ] },
  { id: 'workout', title: 'A workout, step by step', steps: [
    'With a coach: your coach guides you through it and logs your weights. Afterwards you see here what you did. A workout your coach gives you to do alone, you open yourself.',
    'Open the session. Every exercise shows its sets, reps and rest, and the weight that suits you today.',
    'Do a set, check the kg and the reps, and tap the tick. The set is saved at once and the rest timer starts.',
    'The timer counts down at the bottom of the screen. Need longer? Tap +15 s. Ready sooner? Skip rest.',
    'Tap the name of an exercise to see how it is done. Equipment taken? Choose Other exercise.',
    'Something hurts or there is no time? Skip exercise. Your coach sees it.',
    'At the end, tap Finish workout and say how hard it was. The weights for next time are worked out from it.',
  ] },
  { id: 'offline', title: 'In the gym without signal', steps: [
    'The workouts of the coming week are kept on your phone. Open the app once a day with a connection and they are there.',
    'Log your sets as usual. A line at the top shows how many changes are waiting on your phone.',
    'As soon as you are online again, everything is sent by itself. Do not sign out before that.',
  ] },
  { id: 'progress', title: 'Progress and your coach', link: { href: '/app/progress', label: 'All progress' }, steps: [
    'Progress shows your records, your estimated 1RM per lift, your running and your body measurements.',
    'With a coach: fill in the weekly check-in (about 2 minutes) and send messages from Home.',
    'At a follow-up talk your coach looks at your progress with you and adjusts your program.',
  ] },
  { id: 'phone', title: 'Phone, watch and reminders', link: { href: '/app/settings#reminders', label: 'Reminders' }, steps: [
    'iPhone: open Trainbord in Safari, tap the Share button, then Add to Home Screen.',
    'Android: open the browser menu and tap Install app or Add to home screen.',
    'In Settings, turn on reminders for training days and for your check-in.',
    'In the Trainbord app for iPhone or Android, connect your watch through Apple Health or Health Connect for a readiness score every morning.',
  ] },
];

const COACH: Part[] = [
  { id: 'clients', title: 'Your clients', link: { href: '/app/athletes', label: 'Add a client' }, steps: [
    'Add a client with just a name. You can log their sessions straight away.',
    'Send them their personal invite link (valid for 14 days), or give them your company code.',
    'When they sign up, everything you logged moves into their own account.',
  ] },
  { id: 'intake', title: 'The intake', link: { href: '/app/athletes', label: 'Choose a client' }, steps: [
    'Do this before you make a program: the intake decides what the program looks like.',
    'Open the page of your client, choose Intake and tap Fill in the intake. You do it together, and it saves as you type.',
    'You go through the goal, sport history, pain and health, life around training, eating habits, and the days, time and equipment they have.',
    'Take the body measurements, so you can compare at the review.',
    'At the end, plan the first follow-up talk: 4 weeks after the intake.',
  ] },
  { id: 'tests', title: 'Photos and tests', link: { href: '/app/athletes', label: 'Choose a client' }, steps: [
    'At the bottom of the intake, tap Start photos and tests. Or do it later: on the page of your client, under Progress.',
    'Ask for agreement before you take photos. Then take them from behind, from the front and from the side, and during a squat.',
    'Choose the mobility and performance tests that fit your client and the health check. You do not have to do them all.',
    'Write down what stands out and take it along in the program. Pain that does not go away goes to a doctor or physio.',
    'After about 6 weeks you do the screening again, to see what changed.',
  ] },
  { id: 'plan', title: 'Plan training', link: { href: '/app/library', label: 'Open the Library' }, steps: [
    'Choose your client in a program generator, and their days, level and what else is known from the profile are filled in. The rest, such as pain or the goal, you take into account yourself.',
    'In the Library, pick a program and assign it with a start date. The Program, Running and Triathlon generators make one to measure.',
    'Your client does not see the program: only which week it is, when you train together, and afterwards what they did. On their page, under Training, you can open it for them.',
    'In the calendar, plan a single session: who it is for, which coach of your club gives it, the time and the duration.',
    'The generator makes a complete personal, duo or group training from your time and your material.',
  ] },
  { id: 'live', title: 'During the session', steps: [
    'Open the page of your client: the workout of today is at the top. Tap Start and go through it exercise by exercise, logging the weights as you go.',
    'A workout to do alone? Under Training, open the program, choose the workout and tap Give to do alone.',
    'Swap or skip an exercise when needed: afterwards the client sees what they did.',
    'After the training, send your client a word: it is on top of their home screen. Something stiff or weak? Under Training, give homework, such as mobility: the client ticks off the days.',
  ] },
  { id: 'follow', title: 'Follow up', link: { href: '/app/check-ins', label: 'Check-ins' }, steps: [
    'Plan a follow-up talk of 30 minutes every few weeks.',
    'Read the weekly check-ins and answer in the messages, next to their training.',
    'In the follow-up, measure progress and adapt the program: lighter, heavier or with other exercises.',
  ] },
  { id: 'club', title: 'Your club', link: { href: '/app/team', label: 'Team' }, steps: [
    'Under Team you add the coaches of your club and see who gives which session.',
    'Clients join your club with the company code; each club only sees what happens with them.',
  ] },
];

export default function Page() {
  return <Suspense><Guide /></Suspense>;
}

function Guide() {
  const tx = useT();
  const role = useRole(), own = useBrand()?.only;   // the video says Trainbord, so not for a company with only its own name
  const asked = useSearchParams().get('for');
  const [who, setWho] = useState<'athlete' | 'coach'>(asked === 'coach' || (asked !== 'athlete' && role === 'coach') ? 'coach' : 'athlete');
  const alone = useAlone(role !== 'coach');   // decides which of the two videos
  useEffect(() => { markGuideRead(); }, []);
  const parts = who === 'coach' ? COACH : ATHLETE;
  return (
    <article className="max-w-[760px]">
      <title>{tx('How Trainbord works')}</title>
      <h1 className="text-[clamp(40px,5vw,56px)]">{tx('How Trainbord works')}</h1>
      <p className="mt-3 text-lg text-muted">{who === 'coach' ? tx('From your first client to a full week of training, in seven steps.') : tx('From your first login to your first finished workout, step by step.')}</p>
      {!own && <div className="mt-6"><HowVideo who={who === 'coach' ? 'coach' : alone ? 'alone' : 'coached'} /></div>}
      {role === 'coach' && (
        <div role="tablist" aria-label={tx('Guide for')} className="mt-6 inline-flex rounded-md border border-line p-1">
          {(['coach', 'athlete'] as const).map((w) => (
            <button key={w} role="tab" aria-selected={who === w} onClick={() => setWho(w)}
              className={`min-h-10 rounded px-4 text-sm font-semibold ${who === w ? 'bg-raised text-ink' : 'text-muted hover:text-ink'}`}>
              {w === 'coach' ? tx('For coaches') : tx('For athletes')}
            </button>
          ))}
        </div>
      )}
      <nav aria-label={tx('On this page')} className="mt-6 flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted">
        {parts.map((p) => <a key={p.id} href={`#${p.id}`} className="underline-offset-4 hover:underline">{tx(p.title)}</a>)}
      </nav>
      <div className="mt-10 space-y-12">
        {parts.map((p, i) => (
          <section key={p.id} id={p.id} aria-labelledby={`h-${p.id}`} className="scroll-mt-24">
            <h2 id={`h-${p.id}`} className="text-[28px]"><span className="figure mr-3 text-muted">{i + 1}</span>{tx(p.title)}</h2>
            <ol className="mt-4 space-y-3">
              {p.steps.map((s, j) => (
                <li key={j} className="grid grid-cols-[1.75rem_1fr] gap-x-2">
                  <span aria-hidden="true" className="mt-0.5 flex size-6 items-center justify-center rounded-full bg-raised text-xs font-semibold text-muted">{j + 1}</span>
                  <p className="max-w-[62ch]">{tx(s)}</p>
                </li>
              ))}
            </ol>
            {p.link && <Link href={p.link.href} className="btn btn-quiet mt-4">{tx(p.link.label)}</Link>}
          </section>
        ))}
      </div>
      <div className="mt-14 flex items-center gap-5 rounded-lg border border-line bg-surface p-5">
        <BellaFigure mood="hello" size={96} />
        <div><h2 className="text-[24px]">{tx('Still a question? Ask Bella')}</h2><p className="mt-1 text-muted">{tx('She knows her way around the app and explains training words. You find her at the bottom right of every page.')}</p>
          <button type="button" onClick={askBella} className="btn btn-primary mt-3">{tx('Ask Bella')}</button></div>
      </div>
    </article>
  );
}
