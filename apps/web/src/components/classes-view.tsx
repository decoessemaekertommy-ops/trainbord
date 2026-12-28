'use client';
import { WorkoutStrip } from '@/components/photo';
import { t as tr, useT, dateLocale } from '@/lib/i18n';
import { DateField } from '@/components/date-field';
import { workingCompany } from '@/lib/company';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Modal } from '@/components/modal';
import { type ClassFormat, classFormats, classTitle, fullName, isoDay } from '@/lib/data';
import { bookingError } from '@/lib/classes';
import { useRole } from '@/lib/role';
import { myAthleteId } from '@/lib/nutrition';
import { supabase, userId } from '@/lib/supabase';
import { SubmitButton } from '@/components/submit-button';

// Group classes: group training, spinning and Swiss Jump. Shown in a panel of the calendar, for coaches (publish, edit,
// delete, see who booked) and athletes (see what is on, book, cancel, see their bookings).
// Coaches publish a class with a time, place and number of places; only their own athletes see it and book a place.
// A booking puts the class in the athlete's calendar and in the coach's; the free places update live.
// A full class has a waitlist: a freed place goes to the first one waiting, who gets a message (and a push).

type Cls = { id: string; format: ClassFormat; title: string; starts_at: string; ends_at: string; location: string; capacity: number; booked: number; info: string };
type Booking = { class_id: string; athlete_id: string; created_at: string; athletes: { first_name: string; last_name: string } | null };
type Note = { id: string; title: string; body: string; created_at: string; read_at: string | null };
const SEL = 'id, format, title, starts_at, ends_at, location, capacity, booked, info';
const hhmm = (t: string) => new Date(t).toLocaleTimeString(dateLocale(), { hour: '2-digit', minute: '2-digit' });
const dayLabel = (t: string) => new Date(t).toLocaleDateString(dateLocale(), { weekday: 'long', day: 'numeric', month: 'long' });

/**
 * `embedded`: inside the calendar panel (no page title). `onChange` runs after any change.
 * `focus`: a class to show first and highlight (from a class block in the calendar).
 */
export function ClassesView({ embedded = false, onChange, focus }: { embedded?: boolean; onChange?: () => void; focus?: string }) {
  const tx = useT();
  const coach = useRole() === 'coach';
  const [onlyMine, setOnlyMine] = useState(false);   // athlete: only the classes they booked or wait for
  const [list, setList] = useState<Cls[] | null>(null);
  const [past, setPast] = useState(false);
  const [bookings, setBookings] = useState<Booking[]>([]);   // coach: who booked; athlete: own bookings
  const [waiting, setWaiting] = useState<Booking[]>([]);      // coach: who waits, in order
  const [myPlace, setMyPlace] = useState<Map<string, number>>(new Map());   // athlete: class → place on the waitlist
  const [notes, setNotes] = useState<Note[]>([]);
  const [edit, setEdit] = useState<Cls | 'new' | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');
  const [v, setV] = useState(0);
  const reload = () => setV((x) => x + 1);

  useEffect(() => {
    let live = true;
    (async () => {
      const now = new Date(), from = new Date(now.getTime() - 30 * 864e5);
      let q = supabase.from('group_classes').select(SEL);
      const co = coach ? await workingCompany() : null;
      if (co) q = q.eq('company_id', co);
      // a coach looking at their own training: not the classes they give, and only their own places, though they may read more
      const me = coach ? '' : await myAthleteId().catch(() => '');
      if (!coach) q = q.neq('coach_id', await userId());
      q = past ? q.gte('starts_at', from.toISOString()).lt('starts_at', now.toISOString()).order('starts_at', { ascending: false })
        : q.gte('ends_at', now.toISOString()).order('starts_at');
      const { data, error } = await q.limit(100);
      const ids = (data ?? []).map((c) => c.id);
      const [b, w, mine, n] = await Promise.all([
        ids.length ? supabase.from('class_bookings').select('class_id, athlete_id, created_at, athletes(first_name, last_name)').in('class_id', ids).order('created_at') : { data: [] },
        ids.length ? supabase.from('class_waitlist').select('class_id, athlete_id, created_at, athletes(first_name, last_name)').in('class_id', ids).order('created_at') : { data: [] },
        supabase.rpc('my_waitlist'),
        supabase.from('notifications').select('id, title, body, created_at, read_at').like('kind', 'class_%').order('created_at', { ascending: false }).limit(6),
      ]);
      if (!live) return;
      if (error) setError(tr('The classes could not be loaded. Reload the page to try again.'));
      setList((data as Cls[] | null) ?? []);
      const own = (l: unknown) => ((l as Booking[] | null) ?? []).filter((x) => coach || x.athlete_id === me);
      setBookings(own(b.data));
      setWaiting(own(w.data));
      setMyPlace(new Map((mine.data ?? []).map((r) => [r.class_id, r.place])));
      setNotes(n.data ?? []);
      if ((n.data ?? []).some((x) => !x.read_at)) await supabase.rpc('mark_notifications_read', { p_kind_prefix: 'class_' });
    })();
    return () => { live = false; };
  }, [past, v, coach]);

  // places taken change live while someone else books
  useEffect(() => {
    const ch = supabase.channel(`classes-view-${Math.random().toString(36).slice(2)}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'group_classes' }, () => setV((x) => x + 1))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'class_bookings' }, () => setV((x) => x + 1)).subscribe();
    return () => { supabase.removeChannel(ch); };
  }, []);

  async function rpc(id: string, fn: 'book_class' | 'cancel_booking' | 'join_waitlist' | 'leave_waitlist', args: Record<string, string>) {
    setBusy(id); setError('');
    const { error } = await supabase.rpc(fn, args as never);
    setBusy('');
    if (error) setError(bookingError(error.message));
    reload(); onChange?.();
  }
  async function remove(c: Cls) {
    const n = c.booked ? ` ${tr(c.booked > 1 ? '{n} booked athletes lose their place.' : '{n} booked athlete loses their place.', { n: c.booked })}` : '';
    if (!confirm(`${tr('Delete {c} on {d}?', { c: classTitle(c), d: dayLabel(c.starts_at) })}${n}`)) return;
    const { error } = await supabase.from('group_classes').delete().eq('id', c.id);
    if (error) setError(tx('The class could not be deleted.'));
    reload(); onChange?.();
  }

  // a class opened from the calendar: scroll to it once it is there
  useEffect(() => {
    if (focus && list?.some((c) => c.id === focus)) document.getElementById(`c-${focus}`)?.scrollIntoView({ block: 'center' });
  }, [focus, list]);

  // group by day
  const days = new Map<string, Cls[]>();
  const booked = (id: string) => bookings.some((b) => b.class_id === id) || myPlace.has(id);
  for (const c of (list ?? []).filter((c) => coach || !onlyMine || booked(c.id))) { const k = isoDay(new Date(c.starts_at)); days.set(k, [...(days.get(k) ?? []), c]); }

  return (
    <>
      {!embedded && <title>{tx('Classes · Trainbord')}</title>}
      {!embedded && <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[clamp(40px,5vw,56px)]">{tx('Classes')}</h1>
          <p className="mt-1 max-w-[62ch] text-muted">
            {coach ? tx('Group training, spinning and Swiss Jump. Your athletes see the classes you publish here and book a place themselves.')
              : tx('Group training, spinning and Swiss Jump from your coach. Book a place and the class goes into your calendar.')}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/app/calendar" className="btn btn-quiet">{tx('Calendar')}</Link>
          {coach && <button className="btn btn-primary" onClick={() => setEdit('new')}>{tx('New class')}</button>}
        </div>
      </div>}
      {embedded && (
        <div className="flex flex-wrap items-start justify-between gap-3">
          <p className="max-w-[52ch] text-muted">
            {coach ? tx('Group training, spinning and Swiss Jump. Your athletes see these classes in their calendar and book a place themselves.')
              : tx('Group training, spinning and Swiss Jump from your coach. Book a place and the class goes into your calendar.')}
          </p>
          {coach && <button className="btn btn-primary" onClick={() => setEdit('new')}>{tx('New class')}</button>}
        </div>
      )}

      <div className={`${embedded ? 'mt-4' : 'mt-6'} flex flex-wrap gap-1.5`} role="tablist" aria-label={tx('Which classes')}>
        {(coach ? [['soon', tx('Coming up')], ['past', tx('Past 30 days')]] as const : [['soon', tx('All coming up')], ['mine', tx('My bookings')]] as const).map(([k, l]) => {
          const on = k === 'past' ? past : k === 'mine' ? onlyMine && !past : !past && !onlyMine;
          return (
            <button key={k} role="tab" aria-selected={on} onClick={() => { setPast(k === 'past'); setOnlyMine(k === 'mine'); }}
              className={`min-h-10 rounded-md border px-3 text-sm ${on ? 'border-ink bg-ink text-surface' : 'border-line bg-surface hover:border-muted'}`}>{tx(l)}</button>
          );
        })}
      </div>
      {error && <p role="alert" className="mt-4 text-danger">{error}</p>}

      {notes.length > 0 && !past && (
        <section aria-label={tx('Latest updates')} className="mt-6 rounded-lg border border-line bg-surface">
          <h2 className="px-4 pt-3 text-sm font-semibold">{tx('Latest updates')}</h2>
          <ul className="divide-y divide-line">
            {notes.map((x) => (
              <li key={x.id} className="flex flex-wrap items-baseline justify-between gap-x-4 px-4 py-2 text-sm">
                <span>{!x.read_at && <span className="mr-2 inline-block size-2 rounded-full bg-ember" aria-label={tx('New')} />}<span className="font-semibold">{tx(x.title)}</span>{x.body ? ` · ${tx(x.body)}` : ''}</span>
                <span className="text-muted">{new Date(x.created_at).toLocaleString(dateLocale(), { weekday: 'short', hour: '2-digit', minute: '2-digit' })}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {list === null ? <p className="mt-6 text-muted">{tx('Loading classes…')}</p>
        : !list.length ? (
          <p className="mt-6 rounded-lg border border-line bg-surface px-5 py-4 text-muted">
            {past ? tx('No classes in the past 30 days.') : coach ? tx('No classes planned. Publish one with New class.') : tx('Your coach has no classes planned right now. New ones appear here and in your calendar.')}
          </p>
        ) : !days.size ? (
          <p className="mt-6 rounded-lg border border-line bg-surface px-5 py-4 text-muted">{tx('You have not booked a class yet. Book one under All coming up.')}</p>
        ) : (
          <div className="mt-6 space-y-8">
            {[...days].map(([k, cs]) => (
              <section key={k} aria-label={dayLabel(cs[0].starts_at)}>
                <h2 className="text-xl">{dayLabel(cs[0].starts_at)}</h2>
                <ul className={`mt-3 grid gap-3 ${embedded ? '' : 'lg:grid-cols-2'}`}>
                  {cs.map((c) => {
                    const who = bookings.filter((b) => b.class_id === c.id);
                    const queue = waiting.filter((b) => b.class_id === c.id);
                    const place = myPlace.get(c.id);
                    const mine = !coach && who.length > 0;    // an athlete only sees their own booking
                    const left = c.capacity - c.booked, started = new Date(c.starts_at).getTime() <= Date.now();
                    return (
                      <li key={c.id} id={`c-${c.id}`} className={`overflow-hidden rounded-lg border bg-surface p-5 ${focus === c.id ? 'border-ember' : 'border-line'}`}>
                        {!past && <WorkoutStrip w={{ title: c.title, format: c.format }} className="-mx-5 -mt-5 mb-4 aspect-[5/2] sm:aspect-[3/1]" sizes="(min-width: 1024px) 450px, 100vw" />}
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <p className="text-lg font-semibold">{classTitle(c)}</p>
                            <p className="text-sm text-muted">
                              {hhmm(c.starts_at)}–{hhmm(c.ends_at)}{c.location ? ` · ${c.location}` : ''}{c.title ? ` · ${tx(classFormats.find((f) => f.v === c.format)?.l ?? '')}` : ''}
                            </p>
                          </div>
                          {mine && <span className="rounded-full bg-turf/20 px-3 py-1 text-sm font-semibold text-turf">{tx('Booked')}</span>}
                          {!mine && place && <span className="rounded-full bg-lane/20 px-3 py-1 text-sm font-semibold">{tx('Waitlist #')}{place}</span>}
                        </div>
                        <div className="mt-4">
                          <div className="h-2 rounded-full bg-raised" aria-hidden="true">
                            <div className={`h-full rounded-full ${left ? 'bg-ember' : 'bg-muted'}`} style={{ width: `${(c.booked / c.capacity) * 100}%` }} />
                          </div>
                          <p className="mt-1 text-sm text-muted" aria-live="polite">{c.booked} {tx('of')}{' '}{c.capacity} {tx('places taken ·')}{' '}{left ? tr('{n} free', { n: left }) : 'full'}{coach && queue.length ? ` · ${queue.length} waiting` : ''}</p>
                        </div>
                        {c.info && <p className="mt-3 whitespace-pre-wrap text-sm">{c.info}</p>}

                        {coach && (
                          <>
                            <h3 className="mt-4 text-sm font-semibold">{tx('Booked (')}{who.length})</h3>
                            {who.length ? (
                              <ul className="mt-1 divide-y divide-line rounded-md border border-line">
                                {who.map((b) => (
                                  <li key={b.athlete_id} className="flex min-h-10 items-center justify-between gap-3 px-3 text-sm">
                                    <span>{fullName(b.athletes)}</span>
                                    <button disabled={!!busy} onClick={() => confirm(tr('Remove {a} from this class?', { a: fullName(b.athletes) })) && rpc(c.id, 'cancel_booking', { p_class: c.id, p_athlete: b.athlete_id })}
                                      className="text-muted underline underline-offset-4 hover:text-danger">{tx('Remove')}</button>
                                  </li>
                                ))}
                              </ul>
                            ) : <p className="mt-1 text-sm text-muted">{tx('Nobody yet.')}</p>}
                            {queue.length > 0 && (
                              <>
                                <h3 className="mt-4 text-sm font-semibold">{tx('Waitlist (')}{queue.length})</h3>
                                <ol className="mt-1 list-inside list-decimal rounded-md border border-line px-3 py-2 text-sm">
                                  {queue.map((b) => <li key={b.athlete_id}>{fullName(b.athletes)}</li>)}
                                </ol>
                                <p className="mt-1 text-xs text-muted">{tx('A freed place, or a higher capacity, goes to the first one waiting.')}</p>
                              </>
                            )}
                            <div className="mt-4 flex gap-2">
                              <button className="btn btn-quiet" onClick={() => setEdit(c)}>{tx('Edit')}</button>
                              <button className="btn btn-quiet text-danger" onClick={() => remove(c)}>{tx('Delete')}</button>
                            </div>
                          </>
                        )}
                        {!coach && !started && (
                          <div className="mt-4">
                            {mine
                              ? <button className="btn btn-quiet" disabled={busy === c.id} onClick={() => confirm(tx('Cancel your booking? Your place goes to someone else.')) && rpc(c.id, 'cancel_booking', { p_class: c.id })}>{busy === c.id ? tx('Cancelling…') : tx('Cancel my booking')}</button>
                              : left > 0
                                ? <button className="btn btn-primary" disabled={busy === c.id} onClick={() => rpc(c.id, 'book_class', { p_class: c.id })}>{busy === c.id ? tx('Booking…') : tx('Book my place')}</button>
                                : place
                                  ? (
                                    <div className="flex flex-wrap items-center gap-3">
                                      <p className="text-sm">{tx('You are number')}{' '}{place} {tx('on the waitlist. If a place frees up, you are booked and get a message.')}</p>
                                      <button className="btn btn-quiet" disabled={busy === c.id} onClick={() => rpc(c.id, 'leave_waitlist', { p_class: c.id })}>{busy === c.id ? tx('Leaving…') : tx('Leave waitlist')}</button>
                                    </div>
                                  )
                                  : <button className="btn btn-quiet" disabled={busy === c.id} onClick={() => rpc(c.id, 'join_waitlist', { p_class: c.id })}>{busy === c.id ? tx('Joining…') : tx('Join the waitlist')}</button>}
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </section>
            ))}
          </div>
        )}

      {edit && <ClassForm c={edit === 'new' ? null : edit} onClose={() => setEdit(null)} onDone={() => { setEdit(null); reload(); onChange?.(); }} />}
    </>
  );
}

/** New or edited class. `at`: a new class starts at this moment (the hour clicked in the calendar), one hour long. */
export function ClassForm({ c, at, onClose, onDone }: { c: Cls | null; at?: Date; onClose: () => void; onDone: () => void }) {
  const tx = useT();
  const [tomorrow] = useState(() => at ?? new Date(Date.now() + 864e5));
  const startAt = c ? hhmm(c.starts_at) : at ? hhmm(at.toISOString()) : '19:00';
  const endAt = c ? hhmm(c.ends_at) : at ? hhmm(new Date(at.getTime() + 3600e3).toISOString()) : '20:00';
  const [format, setFormat] = useState<ClassFormat>(c?.format ?? 'group');
  const [day, setDay] = useState(() => isoDay(c ? new Date(c.starts_at) : tomorrow));
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);

  async function save(form: FormData) {
    const day = String(form.get('day')), start = new Date(`${day}T${form.get('start')}`), end = new Date(`${day}T${form.get('end')}`);
    if (!(end > start)) return setError(tx('The end time must be after the start time.'));
    if (!c && start.getTime() <= Date.now()) return setError(tx('Choose a moment in the future.'));
    const capacity = Number(form.get('capacity'));
    if (c && capacity < c.booked) return setError(tr('{n} athletes already booked. The number of places cannot be lower.', { n: c.booked }));
    const row = {
      format, title: String(form.get('title') ?? '').trim(), starts_at: start.toISOString(), ends_at: end.toISOString(),
      location: String(form.get('location') ?? '').trim(), capacity, info: String(form.get('info') ?? '').trim(),
    };
    setPending(true); setError('');
    const co = c ? null : await workingCompany();   // a new class goes to the company you work in now
    const { error } = c ? await supabase.from('group_classes').update(row).eq('id', c.id) : await supabase.from('group_classes').insert({ ...row, company_id: co ?? undefined });
    setPending(false);
    if (error) return setError(error.message.includes('capacity') ? tx('The number of places cannot be lower than the bookings.') : tx('The class could not be saved. Check the fields and try again.'));
    onDone();
  }

  return (
    <Modal title={c ? tx('Edit class') : tx('New class')} onClose={onClose}>
      <form action={save} className="grid gap-4 sm:grid-cols-2">
        <fieldset className="sm:col-span-2">
          <legend className="mb-1.5 text-sm">{tx('Type')}</legend>
          <div className="grid grid-cols-3 gap-2">
            {classFormats.map((f) => (
              <label key={f.v} className="flex min-h-11 cursor-pointer items-center justify-center rounded-md border border-line bg-raised px-2 text-center text-sm font-semibold has-checked:border-ember has-checked:bg-ember-soft has-focus-visible:ring-2 has-focus-visible:ring-ember">
                <input type="radio" name="format" value={f.v} checked={format === f.v} onChange={() => setFormat(f.v)} className="sr-only" />{tx(f.l)}
              </label>
            ))}
          </div>
        </fieldset>
        <label className="sm:col-span-2"><span className="mb-1.5 block text-sm">{tx('Title')}{' '}<span className="text-muted">{tx('(optional)')}</span></span>
          <input name="title" maxLength={120} defaultValue={c?.title} placeholder={classFormats.find((f) => f.v === format)?.l} className="field" /></label>
        <div className="sm:col-span-2"><DateField name="day" value={day} onChange={setDay} required /></div>
        <label><span className="mb-1.5 block text-sm">{tx('Start')}</span><input name="start" type="time" required step={60} defaultValue={startAt} className="field" /></label>
        <label><span className="mb-1.5 block text-sm">{tx('End')}</span><input name="end" type="time" required step={60} defaultValue={endAt} className="field" /></label>
        <label><span className="mb-1.5 block text-sm">{tx('Location')}</span><input name="location" maxLength={120} defaultValue={c?.location} placeholder={tx('e.g. Studio 2')} className="field" /></label>
        <label><span className="mb-1.5 block text-sm">{tx('Places')}</span><input name="capacity" type="number" required min={Math.max(1, c?.booked ?? 1)} max={200} defaultValue={c?.capacity ?? 12} className="field" /></label>
        <label className="sm:col-span-2"><span className="mb-1.5 block text-sm">{tx('Extra information')}{' '}<span className="text-muted">{tx('(optional)')}</span></span>
          <textarea name="info" maxLength={2000} rows={3} defaultValue={c?.info} placeholder={tx('What to bring, level, where to meet…')} className="field" /></label>
        {c && c.booked > 0 && <p className="text-sm text-muted sm:col-span-2">{c.booked} {tx('athletes booked. A new time moves the class in their calendars.')}</p>}
        {error && <p role="alert" className="text-sm text-danger sm:col-span-2">{error}</p>}
        <SubmitButton className="btn btn-primary sm:col-span-2" busy={pending}>{pending ? tx('Saving…') : c ? tx('Save changes') : tx('Publish class')}</SubmitButton>
      </form>
    </Modal>
  );
}
