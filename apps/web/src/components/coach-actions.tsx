'use client';
import { TextMorph } from '@/components/motion';
import { t as tr, useT, dateLocale } from '@/lib/i18n';
// What a coach does about a flag without opening the program editor: make the next workout lighter,
// move a program a week later, and keep private notes on an athlete.
import { useEffect, useState } from 'react';
import { Modal } from '@/components/modal';
import { supabase } from '@/lib/supabase';
import { SubmitButton } from '@/components/submit-button';
import { friendly } from '@/lib/errors';

/** "Lighter next workout": one set less, 10% less weight, RPE 1 lower, with an optional note for the athlete. */
export function LightenNext({ athleteId, name, className = 'btn btn-quiet', onDone }: { athleteId: string; name: string; className?: string; onDone?: (msg: string) => void }) {
  const tx = useT();
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function save() {
    setBusy(true); setError('');
    const { data, error } = await supabase.rpc('lighten_next', { p_athlete: athleteId, p_note: note.trim() });
    setBusy(false);
    if (error) return setError(/no planned workout/.test(error.message)
      ? tr('{n} has no planned workout and no program of yours. Plan a session first.', { n: name }) : tr('This could not be saved. Try again.'));
    setOpen(false); setNote('');
    onDone?.(data === 'workout' ? tr('The next planned workout of {n} is lighter now.', { n: name }) : tr('The next workout {n} plans from the program will be lighter.', { n: name }));
  }
  return (
    <>
      <button onClick={() => setOpen(true)} className={className}>{tx('Lighter next workout')}</button>
      {open && (
        <Modal title={tx('Lighter next workout')} onClose={() => setOpen(false)}>
          <p>{tx('Every exercise of the next workout of')}{' '}{name} {tx('gets one set less, about 10% less weight and an RPE 1 lower. The rest of the program stays as it is.')}</p>
          <label className="mt-4 block text-sm font-semibold" htmlFor="ln-note">{tx('Message on the workout (optional)')}</label>
          <textarea id="ln-note" value={note} onChange={(e) => setNote(e.target.value)} maxLength={1000} rows={3}
            placeholder={tx('Your knee hurt last time: take it easy and stop when it hurts.')} className="mt-1 w-full rounded-md border border-line bg-ground p-3" />
          {error && <p role="alert" className="mt-2 text-sm text-danger">{error}</p>}
          <div className="mt-4 flex gap-2">
            <button onClick={save} disabled={busy} className="btn btn-primary"><TextMorph>{busy ? tx('Saving…') : tx('Make it lighter')}</TextMorph></button>
            <button onClick={() => setOpen(false)} className="btn btn-quiet">{tx('Cancel')}</button>
          </div>
        </Modal>
      )}
    </>
  );
}

const plusDays = (iso: string, n: number) => { const d = new Date(`${iso}T12:00`); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };

/**
 * Moves a program one week later (or back): every workout not done yet falls a week later, so an athlete who
 * missed a week is not behind. Planned sessions keep their time. Coach and athlete can both do this.
 */
export async function shiftProgram(assignmentId: string, startDate: string, weeks: number): Promise<string> {
  const next = plusDays(startDate, 7 * weeks);
  const { error } = await supabase.from('plan_assignments').update({ start_date: next }).eq('id', assignmentId);
  if (error) throw new Error(tr('The program could not be moved. Try again.'));
  return next;
}

export function ShiftProgram({ assignmentId, startDate, onDone }: { assignmentId: string; startDate: string; onDone: (start: string) => void }) {
  const tx = useT();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [undo, setUndo] = useState<string | null>(null);
  async function go(weeks: number) {
    setBusy(true); setMsg('');
    try {
      const was = startDate;
      const start = await shiftProgram(assignmentId, startDate, weeks);
      setUndo(weeks > 0 ? was : null);
      setMsg(weeks > 0 ? tx('Moved a week later: what is not done yet falls a week later.') : tx('Moved back.'));
      onDone(start);
    } catch (e) { setMsg(friendly(e)); }
    setBusy(false);
  }
  return (
    <span className="flex flex-wrap items-center gap-x-4 gap-y-1">
      <button onClick={() => go(1)} disabled={busy} className="text-sm underline underline-offset-4">{tx('Move a week later')}</button>
      {undo && <button onClick={() => go(-1)} disabled={busy} className="text-sm text-muted underline underline-offset-4">{tx('Undo')}</button>}
      {msg && <span role="status" className="text-sm text-muted">{msg}</span>}
    </span>
  );
}

type Note = { id: string; body: string; pinned: boolean; updated_at: string };

/** Private notes on one athlete: injuries, agreements, goals. Only this coach sees them; pinned notes first. */
export function CoachNotes({ athleteId }: { athleteId: string }) {
  const tx = useT();
  const [list, setList] = useState<Note[] | null>(null);
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const [v, setV] = useState(0);
  useEffect(() => {
    let live = true;
    supabase.from('coach_notes').select('id, body, pinned, updated_at').eq('athlete_id', athleteId)
      .order('pinned', { ascending: false }).order('updated_at', { ascending: false })
      .then(({ data, error }) => { if (live) { setList((data ?? []) as Note[]); if (error) setError(tr('Notes could not be loaded.')); } });
    return () => { live = false; };
  }, [athleteId, v]);

  async function add(e: React.FormEvent) {
    e.preventDefault();
    if (!text.trim()) return;
    const { error } = await supabase.from('coach_notes').insert({ athlete_id: athleteId, body: text.trim().slice(0, 4000) });
    if (error) return setError(tx('The note could not be saved. Try again.'));
    setText(''); setError(''); setV((x) => x + 1);
  }
  async function pin(n: Note) { const { error } = await supabase.from('coach_notes').update({ pinned: !n.pinned }).eq('id', n.id); setError(error ? tx('That could not be saved. Try again.') : ''); setV((x) => x + 1); }
  async function remove(n: Note) {
    if (!confirm(tx('Delete this note?'))) return;
    const { error } = await supabase.from('coach_notes').delete().eq('id', n.id); setError(error ? tx('The note could not be deleted. Try again.') : ''); setV((x) => x + 1);
  }

  return (
    <section aria-labelledby="h-notes">
      <h2 id="h-notes" className="text-[28px]">{tx('Notes')}</h2>
      <p className="mt-1 text-sm text-muted">{tx('Only you see these: injuries, agreements, goals.')}</p>
      <form onSubmit={add} className="mt-3">
        <label htmlFor="new-note" className="sr-only">{tx('New note')}</label>
        <textarea id="new-note" value={text} onChange={(e) => setText(e.target.value)} rows={3} maxLength={4000}
          placeholder={tx('Left knee: no deep jumps until March.')} className="w-full rounded-md border border-line bg-surface p-3" />
        <SubmitButton disabled={!text.trim()} className="btn btn-quiet mt-2">{tx('Add note')}</SubmitButton>
      </form>
      {error && <p role="alert" className="mt-2 text-sm text-danger">{error}</p>}
      {list && list.length > 0 && (
        <ul className="mt-4 space-y-2">
          {list.map((n) => (
            <li key={n.id} className={`rounded-lg border bg-surface p-3 ${n.pinned ? 'border-ink' : 'border-line'}`}>
              <p className="whitespace-pre-wrap">{n.body}</p>
              <p className="mt-2 flex flex-wrap gap-x-4 text-xs text-muted">
                <span>{new Date(n.updated_at).toLocaleDateString(dateLocale(), { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                <button onClick={() => pin(n)} className="underline underline-offset-4">{n.pinned ? tx('Unpin') : tx('Pin to top')}</button>
                <button onClick={() => remove(n)} className="underline underline-offset-4">{tx('Delete')}</button>
              </p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
