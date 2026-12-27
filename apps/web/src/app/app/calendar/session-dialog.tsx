'use client';
import { exName } from '@/lib/i18n/exercises';
import { t as tr, useT, dateLocale } from '@/lib/i18n';
import { exText } from '@/lib/i18n/exercises';
import { DateField } from '@/components/date-field';
import Link from 'next/link';
import { useState } from 'react';
import { workoutLabel } from '@/lib/plan-label';
import { ExerciseInfo } from '@/components/exercise-info';
import { Modal } from '@/components/modal';
import { classTitle, formatLabel, fullName, isoDay } from '@/lib/data';
import { bookingError } from '@/lib/classes';
import { TALK } from '@/lib/talks';
import { supabase } from '@/lib/supabase';
import { Session, Unit, hhmm, status } from './shared';

import { Duration, clampMin } from './own-plan-dialog';

export function SessionDialog({ u, coach, onClose, onChanged, onManage }: { u: Unit; coach: boolean; onClose: () => void; onChanged: () => void; onManage: (classId: string) => void }) {
  const tx = useT();
  const s = u.s, ids = u.all.map((x) => x.id), cls = u.cls;
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [minutes, setMinutes] = useState(s.planned_minutes);
  const [saved, setSaved] = useState('');
  const [busy, setBusy] = useState(false);
  const ex = [...s.workout_exercises].sort((a, b) => a.position - b.position);
  const group = s.format !== 'pt' && s.format !== 'self';
  const own = s.format === 'self';
  const [opened] = useState(() => Date.now());
  const future = new Date(s.scheduled_at).getTime() > opened;
  const when = new Date(s.scheduled_at);
  const [day, setDay] = useState(isoDay(when));
  const [time, setTime] = useState(hhmm(when));

  async function saveMinutes() {
    const { error } = await supabase.from('workouts').update({ planned_minutes: clampMin(minutes) }).in('id', ids);
    if (error) return setError(tx('The duration could not be saved.'));
    setSaved(tx('Saved')); onChanged();   // reload the calendar so the block gets its new length
  }
  async function remove(only?: Session) {
    if (cls && only) return unbook(only);
    const what = only ? tr('{a} from "{w}"', { a: fullName(only.athletes), w: tx(s.title) }) : group ? tr('"{w}" for all {n} participants', { w: tx(s.title), n: u.all.length }) : tr('"{w}" for {a}', { w: tx(s.title), a: fullName(s.athletes) });
    if (!confirm(tx('Delete {a}?', { a: what }))) return;
    const { error } = await supabase.from('workouts').delete().in('id', only ? [only.id] : ids);
    if (error) return setError(tx('The session could not be deleted.'));
    onChanged();
  }
  /** cancel a class booking: the coach for a participant, the athlete for themselves */
  async function unbook(only?: Session) {
    if (!cls) return;
    if (!confirm(only ? tr('Remove {a} from {c}? Their place frees up.', { a: fullName(only.athletes), c: classTitle(cls) }) : tr('Cancel your booking for {c}?', { c: classTitle(cls) }))) return;
    setBusy(true);
    const { error } = await supabase.rpc('cancel_booking', only ? { p_class: cls.id, p_athlete: only.athlete_id } : { p_class: cls.id });
    setBusy(false);
    if (error) return setError(bookingError(error.message));
    onChanged();
  }
  async function book() {
    if (!cls) return;
    setBusy(true); setError('');
    const { error } = await supabase.rpc('book_class', { p_class: cls.id });
    setBusy(false);
    if (error) return setError(bookingError(error.message));
    onChanged();
  }
  /** athlete, full class: join the waitlist and show the place you got */
  const [place, setPlace] = useState<number | null>(null);
  async function wait() {
    if (!cls) return;
    setBusy(true); setError('');
    const { data, error } = await supabase.rpc('join_waitlist', { p_class: cls.id });
    setBusy(false);
    if (error) return setError(bookingError(error.message));
    setPlace((data as { position: number }).position);
  }
  /** athlete: move or unplan their own training */
  async function move() {
    const at = new Date(`${day}T${time}`);
    const { error } = await supabase.from('workouts').update({ scheduled_at: at.toISOString() }).eq('id', s.id);
    if (error) return setError(tx('The session could not be moved.'));
    onChanged();
  }
  /** athlete: could not do it, so it is marked skipped and leaves the to-do list (the coach sees it) */
  async function skipIt() {
    if (!confirm(tr('Mark "{w}" as not done? It leaves your to-do list; your coach sees it was skipped.', { w: tx(s.title) }))) return;
    const { error } = await supabase.from('workouts').update({ status: 'skipped' }).eq('id', s.id);
    if (error) return setError(tx('This could not be saved. Try again.'));
    onChanged();
  }
  async function unplan() {
    if (!confirm(s.plan_workout_id ? tr('Take "{w}" out of your calendar? It goes back to your program to plan again later.', { w: tx(s.title) }) : tr('Delete "{w}"?', { w: tx(s.title) }))) return;
    const { error } = await supabase.from('workouts').delete().eq('id', s.id);
    if (error) return setError(tx('The session could not be removed.'));
    onChanged();
  }

  const range = `${when.toLocaleDateString(dateLocale(), { weekday: 'long', day: 'numeric', month: 'long' })} · ${hhmm(when)}–${hhmm(when.getTime() + s.planned_minutes * 60e3)}`;

  if (cls && !u.all.length) {
    // a class with no row for this user: the coach sees an empty class, the athlete a class open to book
    const left = cls.capacity - cls.booked;
    return (
      <Modal title={classTitle(cls)} onClose={onClose}>
        <p className="text-muted">{range}{cls.location ? ` · ${cls.location}` : ''}</p>
        <p className="mt-3 font-semibold">{cls.booked} {tx('of')}{' '}{cls.capacity} {tx('places taken')}{left > 0 ? ` · ${tr('{n} free', { n: left })}` : tx(' · full')}</p>
        {cls.info && <p className="mt-3 whitespace-pre-wrap text-muted">{cls.info}</p>}
        {error && <p role="alert" className="mt-3 text-sm text-danger">{error}</p>}
        {coach
          ? <button onClick={() => onManage(cls.id)} className="btn btn-primary mt-5 w-full">{tx('Manage class')}</button>
          : future && left > 0
            ? <button onClick={book} disabled={busy} className="btn btn-primary mt-5 w-full">{busy ? tx('Booking…') : tx('Book my place')}</button>
            : future
              ? (place
                ? <p className="mt-5 text-sm">{tx('This class is full. You are number')}{' '}{place} {tx('on the waitlist: if a place frees up, you are booked and get a message.')}</p>
                : <button onClick={wait} disabled={busy} className="btn btn-quiet mt-5 w-full">{busy ? tx('Joining…') : tx('Full · join the waitlist')}</button>)
              : <p className="mt-5 text-sm text-muted">{tx('This class has started.')}</p>}
      </Modal>
    );
  }

  return (
    <>
    <Modal title={coach ? (group ? (cls ? classTitle(cls) : formatLabel(s.format)) : fullName(s.athletes)) : tx(s.title)} onClose={onClose}>
      <p className="text-muted">{range} · {status(s.status)}{cls?.location ? ` · ${cls.location}` : ''}</p>
      <p className="mt-3 text-xl font-semibold">{coach ? tx(s.title) : formatLabel(s.format)}</p>
      {cls && <p className="mt-1 text-sm text-muted">{tx('Class ·')}{' '}{cls.booked} {tx('of')}{' '}{cls.capacity} {tx('places taken')}</p>}
      {coach && own && <p className="mt-1 text-sm text-muted">{tx('Planned by the athlete as their own training.')}</p>}
      {s.plan_workouts?.plans && (
        <p className="mt-1 text-sm text-muted">
          {exText(s.plan_workouts.plans.title)} · {workoutLabel(s.plan_workouts)}{s.plan_workouts.plans.duration_weeks ? ` ${tr('(of {n} weeks)', { n: s.plan_workouts.plans.duration_weeks })}` : ''}
        </p>
      )}
      {coach && group && (
        <ul className="mt-3 divide-y divide-line rounded-md border border-line">
          {u.all.map((x) => (
            <li key={x.id} className="flex min-h-11 items-center justify-between gap-3 px-3">
              <span>{fullName(x.athletes)}</span>
              {(u.all.length > 1 || cls) && <button onClick={() => remove(x)} disabled={busy} className="text-sm text-muted underline underline-offset-4 hover:text-danger">{tx('Remove')}</button>}
            </li>
          ))}
        </ul>
      )}
      {s.purpose ? (
        <>
          <p className="mt-3 text-sm">{coach ? tx(TALK[s.purpose].coach) : tx(TALK[s.purpose].athlete)}</p>
          {coach && <Link href={`/app/athletes/assess?athlete=${s.athlete_id}&w=${s.id}&kind=${s.purpose}`} className="btn btn-primary mt-5 w-full">{tx(TALK[s.purpose].fill)}</Link>}
        </>
      ) : <>
      {s.hidden_content ? <p className="mt-3">{tx('Your coach has this training ready. Afterwards you see here what you did.')}</p> : ex.length ? (
        <ol className="mt-4 list-decimal space-y-1 pl-5">{ex.map((e) => <li key={e.position + e.exercise_name}><button type="button" onClick={() => setInfo(e.exercise_name)} className="text-left underline decoration-line underline-offset-4 hover:decoration-ink">{exName(e.exercise_name)}</button></li>)}</ol>
      ) : <p className="mt-3 text-sm text-muted">{coach || !own ? (coach ? tx('No exercises yet.') : tx('Your coach has not added exercises yet.')) : tx('No exercises listed.')}</p>}
      {!s.hidden_content && <Link href={`/app/workout?id=${s.id}`} className="btn btn-primary mt-5 w-full">{tx('Open workout')}</Link>}
      </>}
      {coach && !own && s.status === 'planned' && !cls && (
        <div className="mt-5 flex items-end gap-3">
          <Duration value={minutes} onChange={setMinutes} />
          <button onClick={saveMinutes} disabled={minutes === s.planned_minutes} className="btn btn-quiet">{tx('Save duration')}</button>
          <span aria-live="polite" className="pb-3 text-sm text-muted">{saved}</span>
        </div>
      )}
      {!coach && own && s.status === 'planned' && (
        <div className="mt-5 grid grid-cols-[1fr_auto] items-end gap-3">
          <div className="col-span-2"><DateField value={day} onChange={setDay} /></div>
          <label><span className="mb-1.5 block text-sm">{tx('Time')}</span><input type="time" step={60} value={time} onChange={(e) => setTime(e.target.value)} className="field" /></label>
          <button onClick={move} disabled={day === isoDay(when) && time === hhmm(when)} className="btn btn-quiet">{tx('Move')}</button>
        </div>
      )}
      {!coach && !own && !cls && <p className="mt-4 text-sm text-muted">{tx('Your coach planned this session. To change the time, send your coach a message.')}</p>}
      {error && <p role="alert" className="mt-3 text-sm text-danger">{error}</p>}
      {coach && !own && !cls && <button onClick={() => remove()} className="btn btn-quiet mt-6 text-danger">{tx('Delete session')}</button>}
      {coach && cls && <button onClick={() => onManage(cls.id)} className="btn btn-quiet mt-6">{tx('Manage class: who booked, edit, delete')}</button>}
      {!coach && own && ['planned', 'in_progress'].includes(s.status) && (
        <div className="mt-6 flex flex-wrap gap-2">
          <button onClick={skipIt} className="btn btn-quiet">{tx('Couldn\'t do it')}</button>
          {s.status === 'planned' && <button onClick={unplan} className="btn btn-quiet text-danger">{s.plan_workout_id ? tx('Take out of my calendar') : tx('Delete')}</button>}
        </div>
      )}
      {!coach && cls && s.status === 'planned' && future && <button onClick={() => unbook()} disabled={busy} className="btn btn-quiet mt-6 text-danger">{tx('Cancel my booking')}</button>}
    </Modal>
    {info && <ExerciseInfo name={info} canSwap={false} preview onSwap={async () => null} onClose={() => setInfo('')} />}
    </>
  );
}

/** Athlete: put a program workout in the calendar at a moment that suits them, or start it now. */
