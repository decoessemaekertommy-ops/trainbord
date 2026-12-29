'use client';
import { VoiceRecorder, canRecord } from '@/components/voice';
import { exName } from '@/lib/i18n/exercises';
import { useT } from '@/lib/i18n';
// Technique videos on a session: the athlete films an exercise and uploads it, the coach watches and writes feedback.
// Private bucket: only the athlete and their coach can open them, through links that expire after an hour.
import { useEffect, useState } from 'react';
import { useAlone } from '@/lib/my-coaches';
import { supabase, userId } from '@/lib/supabase';
import { SubmitButton } from '@/components/submit-button';

type V = { id: string; path: string; exercise_name: string; note: string; coach_comment: string; commented_at: string | null; created_at: string; url?: string };
const BUCKET = 'technique-videos';
const MAX = 50 * 1024 * 1024;
const TYPES = ['video/mp4', 'video/quicktime', 'video/webm'];

export function TechniqueVideos({ workoutId, athleteId, exercises, coach }: { workoutId: string; athleteId: string; exercises: string[]; coach: boolean }) {
  const tx = useT(), alone = useAlone(!coach);
  const [list, setList] = useState<V[] | null>(null);
  const [v, setV] = useState(0);
  const [adding, setAdding] = useState(false);
  const [link, setLink] = useState('');   // the coach's conversation with this client, to answer by voice
  const any = !!list?.length;
  useEffect(() => {
    if (!coach || !any) return;
    let live = true;
    userId().then((me) => supabase.from('coach_athletes').select('id').eq('coach_id', me).eq('athlete_id', athleteId).eq('status', 'active').limit(1)).then(({ data }) => { if (live) setLink(data?.[0]?.id ?? ''); }).catch(() => {});
    return () => { live = false; };
  }, [coach, any, athleteId]);

  useEffect(() => {
    let live = true;
    (async () => {
      const { data } = await supabase.from('workout_videos').select('id, path, exercise_name, note, coach_comment, commented_at, created_at').eq('workout_id', workoutId).order('created_at');
      const rows = (data ?? []) as V[];
      const signed = rows.length ? (await supabase.storage.from(BUCKET).createSignedUrls(rows.map((r) => r.path), 3600)).data ?? [] : [];
      if (live) setList(rows.map((r) => ({ ...r, url: signed.find((x) => x.path === r.path)?.signedUrl ?? undefined })));
    })();
    return () => { live = false; };
  }, [workoutId, v]);

  if (!list) return null;
  if ((coach || alone) && !list.length) return null;   // without a coach nobody looks at the film
  return (
    <section className="mt-10 print:hidden" aria-labelledby="h-videos">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h2 id="h-videos" className="text-xl">{tx('Technique videos')}</h2>
        {!coach && !adding && <button onClick={() => setAdding(true)} className="text-sm font-semibold underline underline-offset-4">{tx('Add a video')}</button>}
      </div>
      {!coach && !list.length && !adding && <p className="mt-1 text-sm text-muted">{tx('Film a set and upload it: your coach looks at your technique and gives feedback.')}</p>}
      {adding && <Upload workoutId={workoutId} athleteId={athleteId} exercises={exercises} onDone={(ok) => { setAdding(false); if (ok) setV((x) => x + 1); }} />}
      <ul className="mt-4 space-y-6">
        {list.map((x) => <Item key={x.id} x={x} coach={coach} link={link} onChange={() => setV((n) => n + 1)} />)}
      </ul>
    </section>
  );
}

function Item({ x, coach, link, onChange }: { x: V; coach: boolean; link: string; onChange: () => void }) {
  const tx = useT();
  const [text, setText] = useState(x.coach_comment);
  const [state, setState] = useState('');
  async function saveComment() {
    setState(tx('Saving…'));
    const { error } = await supabase.from('workout_videos').update({ coach_comment: text.trim().slice(0, 2000) }).eq('id', x.id);
    setState(error ? tx('Not saved. Try again.') : tx('Saved. The athlete can read it.'));
  }
  async function remove() {
    setState(tx('Deleting…'));
    const { error } = await supabase.storage.from(BUCKET).remove([x.path]);
    if (error) return setState(tx('The video could not be deleted. Try again.'));
    const { error: e2 } = await supabase.from('workout_videos').delete().eq('id', x.id);
    if (e2) return setState(tx('The video could not be deleted. Try again.'));
    onChange();
  }
  return (
    <li className="rounded-lg border border-line bg-surface p-4">
      <p className="font-semibold">{x.exercise_name ? exName(x.exercise_name) : tx('Video')}</p>
      {x.url ? <video src={x.url} controls preload="metadata" playsInline className="mt-2 aspect-video max-h-[60vh] w-full rounded-md bg-ink object-contain" />
        : <p className="mt-2 text-sm text-muted">{tx('The video could not be loaded.')}</p>}
      {x.note && <p className="mt-2 text-sm"><span className="text-muted">{tx('Athlete:')}{' '}</span>{x.note}</p>}
      {coach ? (<>
        <form action={saveComment} className="mt-3">
          <label className="block"><span className="mb-1 block text-sm font-semibold">{tx('Your feedback')}</span>
            <textarea value={text} onChange={(e) => { setText(e.target.value); setState(''); }} rows={3} maxLength={2000} className="field min-h-20 py-2" placeholder={tx('What is good, and one thing to change')} />
          </label>
          <div className="mt-2 flex items-center gap-3"><SubmitButton className="btn btn-primary">{tx('Save feedback')}</SubmitButton><span className="text-sm text-muted" aria-live="polite">{state}</span></div>
        </form>
        {link && canRecord() && <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-line pt-3"><span className="text-sm text-muted">{tx('Or say it: your voice message goes to your conversation.')}</span><VoiceRecorder link={link} onSent={() => setState(tx('Sent. It is in your conversation.'))} onError={setState} onBusy={() => {}} /></div>}</>
      ) : (
        <>
          <p className="mt-2 text-sm">{x.coach_comment ? <><span className="font-semibold">{tx('Coach:')}{' '}</span>{x.coach_comment}</> : <span className="text-muted">{tx('Waiting for your coach\'s feedback.')}</span>}</p>
          <div className="mt-2 flex items-center gap-3"><button onClick={remove} className="text-sm text-muted underline underline-offset-4 hover:text-ink">{tx('Delete video')}</button><span className="text-sm text-muted" aria-live="polite">{state}</span></div>
        </>
      )}
    </li>
  );
}

function Upload({ workoutId, athleteId, exercises, onDone }: { workoutId: string; athleteId: string; exercises: string[]; onDone: (ok: boolean) => void }) {
  const tx = useT();
  const [file, setFile] = useState<File | null>(null);
  const [ex, setEx] = useState(exercises[0] ?? '');
  const [note, setNote] = useState('');
  const [state, setState] = useState('');
  const [busy, setBusy] = useState(false);
  async function save() {
    if (!file) return setState(tx('Choose a video first.'));
    if (!TYPES.includes(file.type)) return setState(tx('Use an MP4, MOV or WebM video.'));
    if (file.size > MAX) return setState(tx('The video is larger than 50 MB. Film a shorter clip (one set is enough).'));
    setBusy(true); setState(tx('Uploading…'));
    const ext = file.type === 'video/quicktime' ? 'mov' : file.type === 'video/webm' ? 'webm' : 'mp4';
    const path = `${athleteId}/${workoutId}/${crypto.randomUUID()}.${ext}`;
    const up = await supabase.storage.from(BUCKET).upload(path, file, { contentType: file.type });
    if (up.error) { setBusy(false); return setState(tx('The upload failed. Check your connection and try again.')); }
    const { error } = await supabase.from('workout_videos').insert({ workout_id: workoutId, athlete_id: athleteId, path, exercise_name: ex.slice(0, 120), note: note.trim().slice(0, 500) });
    if (error) { await supabase.storage.from(BUCKET).remove([path]); setBusy(false); return setState(tx('The video could not be saved. Try again.')); }
    setBusy(false); onDone(true);
  }
  return (
    <form action={save} className="mt-4 grid gap-3 rounded-lg border border-line bg-surface p-4">
      <label className="block"><span className="mb-1 block text-sm font-semibold">{tx('Video')}</span>
        <input type="file" accept="video/mp4,video/quicktime,video/webm" onChange={(e) => { setFile(e.target.files?.[0] ?? null); setState(''); }} className="block text-sm" />
        <span className="mt-1 block text-xs text-muted">{tx('One set is enough. At most 50 MB, MP4, MOV or WebM.')}</span>
      </label>
      {exercises.length > 0 && (
        <label className="block"><span className="mb-1 block text-sm font-semibold">{tx('Exercise')}</span>
          <select value={ex} onChange={(e) => setEx(e.target.value)} className="field min-h-10">{exercises.map((n) => <option key={n}>{n}</option>)}</select>
        </label>
      )}
      <label className="block"><span className="mb-1 block text-sm font-semibold">{tx('Question for your coach')}{' '}<span className="font-normal text-muted">{tx('Optional')}</span></span>
        <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} className="field min-h-10" placeholder={tx('For example: do my knees go in on the last reps?')} />
      </label>
      <div className="flex flex-wrap items-center gap-3">
        <SubmitButton busy={busy} className="btn btn-primary">{busy ? tx('Uploading…') : tx('Upload')}</SubmitButton>
        <button type="button" onClick={() => onDone(false)} className="btn btn-quiet">{tx('Cancel')}</button>
        <span className="text-sm text-muted" aria-live="polite">{state}</span>
      </div>
      <p className="text-xs text-muted">{tx('Only you and your coach can watch it. You can delete it at any time.')}</p>
    </form>
  );
}
