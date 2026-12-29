'use client';
import { t as tr, useT, dateLocale } from '@/lib/i18n';
// The intake or a follow-up review, filled in by the coach about one client, during or after the conversation.
// Saves as you go; at the end the next review date is set and can be planned in the calendar right away.
import { CHECK_SEP, FORM, KIND_LABEL, MEASURE_SECTION, PHOTO_VIEWS, photosAgreed, type Field, type Kind, answered, checked, nextReview, track } from '@trainbord/core/assessment';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useRef, useState } from 'react';
import { SportProfileForm } from '@/components/sport-profile';
import { SPORT_COLUMNS, type SportProfile } from '@/lib/sport';
import { CoachHealthCheck, SCREENING_COLUMNS, type Screening } from '@/components/health-screening';
import { AdaptProgram } from '@/components/adapt-program';
import { BodyMeasure } from '@/components/body-measure';
import { PosturePrograms } from '@/components/posture-programs';
import { PlanReview } from '@/components/plan-review';
import { ReviewWins } from '@/components/review-wins';
import { ScreeningPhotos } from '@/components/screening-photos';
import { ScreeningTests } from '@/components/screening-tests';
import { isoDay } from '@/lib/data';
import { supabase } from '@/lib/supabase';

type A = Record<string, string | number>;
type Loaded = { athlete: string; name: string; id: string | null; kind: Kind; held_on: string; next_review: string; answers: A; photos: string[]; prev: { id: string; held_on: string; answers: A; kind: Kind; photos: string[] }[]; screening: Screening; profile: SportProfile | null; workout: string | null };

export default function Page() {
  const tx = useT();
  return <Suspense fallback={<p className="text-muted">{tx('Loading…')}</p>}><Assess /></Suspense>;
}

function Assess() {
  const tx = useT();
  const q = useSearchParams();
  const router = useRouter();
  const [link, setLink] = useState(q.get('id') ?? '');   // from a calendar session we only know the athlete
  const [d, setD] = useState<Loaded | null>(null);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const timer = useRef(0);

  useEffect(() => {
    let live = true;
    (async () => {
      const by = q.get('athlete');
      const { data: l } = by
        ? await supabase.from('coach_athletes').select('id, athlete_id, athletes(first_name, last_name)').eq('athlete_id', by).limit(1).maybeSingle()
        : await supabase.from('coach_athletes').select('id, athlete_id, athletes(first_name, last_name)').eq('id', link).maybeSingle();
      if (!l) { if (live) setError(tr('This athlete could not be found.')); return; }
      const athlete = l.athlete_id as string;
      if (live && l.id !== link) setLink(l.id as string);
      const p = l.athletes as unknown as { first_name: string; last_name: string };
      const [all, hs, sp] = await Promise.all([
        supabase.from('coach_assessments').select('id, kind, held_on, next_review, answers, workout_id, photos').eq('athlete_id', athlete).order('held_on', { ascending: false }),
        supabase.from('health_screenings').select(SCREENING_COLUMNS).eq('athlete_id', athlete).maybeSingle(),
        supabase.from('athletes').select(SPORT_COLUMNS).eq('id', athlete).maybeSingle(),
      ]);
      const list = (all.data ?? []) as { id: string; kind: Kind; held_on: string; next_review: string | null; answers: A; workout_id: string | null; photos: string[] | null }[];
      const workout = q.get('w');
      const open = q.get('a') ? list.find((x) => x.id === q.get('a')) : workout ? list.find((x) => x.workout_id === workout) : undefined;
      const asked = q.get('kind');
      const kind: Kind = open?.kind ?? (asked === 'nutrition' ? 'nutrition' : asked === 'screening' ? 'screening' : asked === 'review' || (asked !== 'intake' && list.some((x) => x.kind === 'intake')) ? 'review' : 'intake');
      const today = isoDay(new Date());
      if (!live) return;
      setD({
        athlete, name: [p.first_name, p.last_name].filter(Boolean).join(' '), id: open?.id ?? null, kind,
        held_on: open?.held_on ?? today, next_review: open?.next_review ?? nextReview(kind, open?.held_on ?? today),
        answers: open?.answers ?? {}, photos: open?.photos ?? [], prev: list.filter((x) => x.id !== open?.id).map((x) => ({ ...x, photos: x.photos ?? [] })), screening: (hs.data as unknown as Screening) ?? null, profile: (sp.data as unknown as SportProfile) ?? null, workout: open?.workout_id ?? workout,
      });
    })();
    return () => { live = false; };
  }, [link, q]);

  // save a moment after the last change; the first save creates the row
  function change(patch: Partial<Loaded>) {
    if (!d) return;
    const next = { ...d, ...patch };
    setD(next);
    window.clearTimeout(timer.current);
    setSaved('saving');
    timer.current = window.setTimeout(() => save(next), 700);
  }
  async function save(x: Loaded): Promise<string | null> {
    const row = { athlete_id: x.athlete, kind: x.kind, held_on: x.held_on, next_review: x.next_review || null, answers: x.answers, workout_id: x.workout };
    const res = x.id ? await supabase.from('coach_assessments').update(row).eq('id', x.id).select('id').single()
      : await supabase.from('coach_assessments').insert(row).select('id').single();
    if (res.error || !res.data) { setSaved('error'); return null; }
    if (!x.id) setD((cur) => (cur ? { ...cur, id: res.data.id } : cur));
    setSaved('saved');
    return res.data.id;
  }

  if (error) return <p role="alert" className="text-danger">{error}</p>;
  if (!d) return <p className="text-muted">{tx('Loading…')}</p>;
  const set = (key: string, v: string | number) => change({ answers: { ...d.answers, [key]: v } });
  const leave = async (to: string, here = false) => {
    window.clearTimeout(timer.current);
    if (!(await save(d))) return;
    if (here) { setD(null); setSaved('idle'); window.scrollTo({ top: 0, behavior: 'instant' }); }   // the same page with another form: start at the top
    router.push(to);
  };   // saved first; when that fails it says so and stays here
  const screened = d.prev.find((x) => x.kind === 'screening');
  const toProgram = d.kind === 'intake' || (d.kind === 'screening' && !screened);   // after the first photos and tests too: a retest goes back to the client
  const prog = answered(d.kind, d.answers);
  const intake = d.prev.find((x) => x.kind === 'intake');
  const last = d.prev.find((x) => track(x.kind) === 'training');
  const lastFood = d.prev.find((x) => x.kind === 'nutrition');

  return (
    <article className="max-w-[820px] pb-24">
      <title>{`${tx(KIND_LABEL[d.kind])} · ${d.name} · ${tx('Trainbord')}`}</title>
      <Link href={`/app/athletes/view?id=${link}`} className="text-sm text-muted underline-offset-4 hover:text-ink hover:underline">← {d.name}</Link>
      <h1 className="mt-4 text-[clamp(36px,5vw,52px)]">{tx(KIND_LABEL[d.kind])}</h1>
      <p className="mt-1 text-muted">{d.name} {tx('· only you see this ·')}{' '}{prog.done} {tx('of')}{' '}{prog.total} {tx('answered ·')}{' '}
        <span role="status">{saved === 'saving' ? tx('Saving…') : saved === 'saved' ? tx('Saved') : saved === 'error' ? <span className="text-danger">{tx('Not saved, check your connection')}</span> : tx('Saves as you type')}</span>
      </p>

      <div className="mt-6 flex flex-wrap items-end gap-4">
        <label className="text-sm"><span className="mb-1 block font-semibold">{tx('Date')}</span>
          <input type="date" value={d.held_on} onChange={(e) => change({ held_on: e.target.value, next_review: nextReview(d.kind, e.target.value) })} className="field" /></label>
        {!d.id && (
          <fieldset className="text-sm"><legend className="mb-1 font-semibold">{tx('Kind')}</legend>
            <div className="flex flex-wrap gap-2">{(['intake', 'review', 'nutrition', 'screening'] as Kind[]).map((k) => (
              <button key={k} type="button" aria-pressed={d.kind === k} onClick={() => setD({ ...d, kind: k, next_review: nextReview(k, d.held_on) })}
                className="btn btn-quiet min-h-10 aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-surface">{tx(KIND_LABEL[k])}</button>
            ))}</div>
          </fieldset>
        )}
      </div>

      {d.kind === 'nutrition' && lastFood && (
        <aside className="mt-6 rounded-lg border border-line bg-surface p-4 text-sm">
          <p className="font-semibold">{tx('Last nutrition talk (')}{short(lastFood.held_on)})</p>
          {lastFood.answers.habits && <p className="mt-1"><span className="text-muted">{tx('Agreed:')}</span> {String(lastFood.answers.habits)}</p>}
          {lastFood.answers.followup && <p><span className="text-muted">{tx('To check:')}</span> {String(lastFood.answers.followup)}</p>}
          <p className="mt-2"><Link href={`/app/athletes/assess?id=${link}&a=${lastFood.id}`} className="underline underline-offset-4">{tx('Open it')}</Link></p>
        </aside>
      )}
      {d.kind === 'review' && (intake || last) && (
        <aside className="mt-6 rounded-lg border border-line bg-surface p-4 text-sm">
          <p className="font-semibold">{tx('To compare with')}</p>
          {intake?.answers.goal && <p className="mt-1"><span className="text-muted">{tx('Goal at the intake (')}{short(intake.held_on)}):</span> {String(intake.answers.goal)}</p>}
          {intake?.answers.measure && <p><span className="text-muted">{tx('How we would know:')}</span> {String(intake.answers.measure)}</p>}
          {intake?.answers.start && <p><span className="text-muted">{tx('Start values:')}</span> {String(intake.answers.start)}</p>}
          {last && last.kind === 'review' && last.answers.plan && <p className="mt-1"><span className="text-muted">{tx('Plan from the last review (')}{short(last.held_on)}):</span> {String(last.answers.plan)}</p>}
          <p className="mt-2"><Link href={`/app/progress?c=${link}`} className="underline underline-offset-4">{tx('Open their progress and tests')}</Link></p>
        </aside>
      )}
      {d.kind === 'review' && (last ?? intake) && <ReviewWins athleteId={d.athlete} since={(last ?? intake)!.held_on} until={d.held_on} />}

      {d.kind === 'intake' && d.profile && (
        <section className="mt-10" aria-labelledby="h-profile">
          <h2 id="h-profile" className="text-[26px]">{tx('Sport profile')}</h2>
          <p className="mb-4 mt-1 max-w-[65ch] text-sm text-muted">{tx('Sport, level, training days and material. The app plans the workouts with it, so save it before you assign a program.')}</p>
          <div className="rounded-lg border border-line bg-surface p-5"><SportProfileForm athleteId={d.athlete} initial={d.profile} coach /></div>
        </section>
      )}

      {FORM[d.kind].map((sec) => (
        <section key={tx(sec.title)} className="mt-10" aria-labelledby={`h-${tx(sec.title)}`}>
          <h2 id={`h-${tx(sec.title)}`} className="text-[26px]">{tx(sec.title)}</h2>
          {sec.intro && <p className="mt-1 max-w-[65ch] text-sm text-muted">{tx(sec.intro)}</p>}
          {sec.title === 'Health' && (
            <CoachHealthCheck athleteId={d.athlete} screening={d.screening} onSaved={(screening) => setD((cur) => (cur ? { ...cur, screening } : cur))} />
          )}
          {MEASURE_SECTION[d.kind] === sec.title && (
            <BodyMeasure athleteId={d.athlete} heldOn={d.held_on} bmId={typeof d.answers.bm_id === 'string' ? d.answers.bm_id : null}
              target={String(d.answers.target_kg ?? '')} onTarget={(v) => set('target_kg', v)} onLink={(id) => set('bm_id', id)} />
          )}
          {d.kind === 'screening' && PHOTO_VIEWS[sec.title] && (
            <ScreeningPhotos views={PHOTO_VIEWS[sec.title]} athleteId={d.athlete} photos={d.photos} heldOn={d.held_on}
              earlier={d.prev.filter((x) => x.kind === 'screening' && x.held_on <= d.held_on)}
              ensureId={async () => { if (d.id) return d.id; window.clearTimeout(timer.current); return save(d); }}
              onChange={(photos) => setD((cur) => (cur ? { ...cur, photos } : cur))}
              answers={d.answers} onAnswer={set} consent={photosAgreed(d.prev.find((x) => x.kind === 'intake')?.answers.photo_consent)} />
          )}
          {d.kind === 'screening' && sec.title === 'Performance tests' && (
            <ScreeningTests athleteId={d.athlete} heldOn={d.held_on} answers={d.answers} onAnswers={(patch) => change({ answers: { ...d.answers, ...patch } })} health={d.screening}
              earlier={d.prev.filter((x) => x.kind === 'screening' && x.held_on < d.held_on)}
              goal={String(d.prev.find((x) => x.kind === 'intake')?.answers.goal ?? '')} sporter={d.prev.find((x) => x.kind === 'intake')?.answers.sporter} />
          )}
          <div className="mt-4 space-y-5">{sec.fields.map((f) => <Question key={f.key} f={f} v={d.answers[f.key]} onChange={(v) => set(f.key, v)} />)}</div>
          {d.kind === 'screening' && sec.fields.some((f) => f.key === 'post_type') && <PosturePrograms type={d.answers.post_type} refer={d.answers.refer} />}
        </section>
      ))}

      {d.kind === 'review' && <AdaptProgram athleteId={d.athlete} name={d.name.split(' ')[0]} answers={d.answers} heldOn={d.held_on} nextReview={d.next_review} />}

      <section className="mt-12 edge-light glow rounded-lg bg-ink p-5 text-ground sm:p-7" aria-labelledby="h-next">
        <h2 id="h-next" className="text-[26px]">{d.kind === 'nutrition' ? tx('Next nutrition check') : d.kind === 'screening' ? tx('Retest') : tx('Next review')}</h2>
        <p className="mt-1 text-sm text-ground/75">{d.kind === 'screening' ? tx('Screen again after 6 weeks, at the end of a training block, to see what changed.') : d.kind === 'intake' ? tx('The first review comes 4 weeks after the intake: early enough to adjust while habits form.') : d.kind === 'nutrition' ? tx('After 4 weeks: long enough to try the new habits, short enough to adjust.') : tx('Every 6 weeks: one training block, then retest and set the next goals.')} {tx('Change the date if it suits better.')}</p>
        <div className="mt-4 flex flex-wrap items-end gap-3">
          <label className="text-sm"><span className="mb-1 block font-semibold">{tx('Date')}</span>
            <input type="date" value={d.next_review} onChange={(e) => change({ next_review: e.target.value })} className="field text-ink" /></label>
          {d.kind !== 'screening' && <PlanReview key={d.next_review} athleteId={d.athlete} name={d.name.split(" ")[0]} date={d.next_review} kind={d.kind === 'nutrition' ? 'nutrition' : 'review'} dark hideDay />}
        </div>
        {d.kind === 'intake' && (
          <div className="mt-7 border-t border-ground/20 pt-5">
            <h3 className="text-[22px]">{tx('Photos and tests')}</h3>
            {screened ? <p className="mt-1 text-sm text-ground/75">{tx('Done on {d}.', { d: short(screened.held_on) })}</p> : (
              <>
                <p className="mt-1 text-sm text-ground/75">{tx('Posture, squat, mobility and performance tests, about 20 minutes. What stands out, you take along in the program.')}</p>
                {!photosAgreed(d.answers.photo_consent) && <p className="mt-2 text-sm">{tx('There is no agreement for photos yet. Ask first, or do only the tests.')}</p>}
                <button type="button" className="btn btn-volt mt-3" onClick={async () => { await leave(`/app/athletes/assess?id=${link}&kind=screening`, true); }}>{tx('Start photos and tests')}</button>
                <p className="mt-2 text-sm text-ground/75">{tx('Rather later? You find it on the page of {n}, under Progress.', { n: d.name.split(' ')[0] })}</p>
              </>
            )}
          </div>
        )}
        {toProgram && (
          <div className="mt-7 border-t border-ground/20 pt-5">
            <h3 className="text-[22px]">{tx('Now the program')}</h3>
            <p className="mt-1 text-sm text-ground/75">{tx('The generator opens for {n}, with the days and the level from the profile filled in.', { n: d.name.split(' ')[0] })}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {([['program', 'Program generator'], ['run', 'Running generator'], ['tri', 'Triathlon generator']] as const).map(([m, l]) => (
                <button key={m} type="button" className="btn btn-volt" onClick={() => leave(`/app/generator?m=${m}&who=${d.athlete}`)}>{tx(l)}</button>
              ))}
            </div>
          </div>
        )}
        <button className={toProgram ? 'mt-5 min-h-11 font-semibold underline underline-offset-4' : 'btn btn-volt mt-6'} onClick={() => leave(`/app/athletes/view?id=${link}`)}>{toProgram ? tx('Done, make the program later') : tx('Done')}</button>
      </section>
    </article>
  );
}

const short = (iso: string) => (iso ? new Date(`${iso.slice(0, 10)}T12:00`).toLocaleDateString(dateLocale(), { day: 'numeric', month: 'short', year: 'numeric' }) : '');

function Question({ f, v, onChange }: { f: Field; v: string | number | undefined; onChange: (v: string | number) => void }) {
  const id = `q-${f.key}`;
  const tx = useT();
  return (
    <div>
      {f.type === 'text' && (
        <>
          <label htmlFor={id} className="block font-semibold">{tx(f.label)}</label>
          {f.hint && <p className="text-sm text-muted">{tx(f.hint)}</p>}
          {f.rows === 1
            ? <input id={id} value={String(v ?? '')} onChange={(e) => onChange(e.target.value)} maxLength={300} className="field mt-1 w-full" />
            : <textarea id={id} value={String(v ?? '')} onChange={(e) => onChange(e.target.value)} rows={f.rows ?? 3} maxLength={4000} className="mt-1 w-full rounded-md border border-line bg-surface p-3" />}
        </>
      )}
      {f.type !== 'text' && (
        <fieldset>
          <legend className="font-semibold">{tx(f.label)}</legend>
          {f.hint && <p className="text-sm text-muted">{tx(f.hint)}</p>}
          <div className="mt-1.5 flex flex-wrap items-center gap-2">
            {f.type === 'scale' && <span className="text-sm text-muted">{tx(f.low)}</span>}
            {f.type === 'checks' && f.options.map((o) => {
              const on = checked(v).includes(o);
              const next = () => { const cur = checked(v); onChange((on ? cur.filter((x) => x !== o) : [...cur, o]).join(CHECK_SEP)); };
              return (
                <button key={o} type="button" aria-pressed={on} onClick={next}
                  className="btn btn-quiet min-h-10 px-3 text-sm aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-surface">{tx(o)}</button>
              );
            })}
            {f.type !== 'checks' && (f.type === 'choice' ? f.options : ['1', '2', '3', '4', '5']).map((o) => {
              const val = f.type === 'scale' ? Number(o) : o;
              return (
                <button key={o} type="button" aria-pressed={v === val} onClick={() => onChange(val)}
                  className={`btn btn-quiet min-h-10 px-3 text-sm aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-surface ${f.type === 'scale' ? 'w-11 px-0' : ''}`}>{f.type === 'scale' ? o : tx(o)}</button>
              );
            })}
            {f.type === 'scale' && <span className="text-sm text-muted">{tx(f.high)}</span>}
          </div>
        </fieldset>
      )}
    </div>
  );
}
