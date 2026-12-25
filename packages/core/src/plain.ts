// Coaching shorthand in plain words, for clients who never heard of RPE or tempo. Every text is a key for the
// app's dictionary plus its numbers.
export type Say = { k: string; v?: Record<string, string | number> };

/** How hard a set should feel, in one word; with reps also how many more you could have done (10 minus the RPE). */
export function effortSay(rpe: number, reps: boolean): Say[] {
  const word: Say = { k: rpe <= 5 ? 'light' : rpe <= 6.5 ? 'fairly light' : rpe <= 7.5 ? 'moderate' : rpe <= 8.5 ? 'hard' : rpe < 10 ? 'very hard' : 'everything you have' };
  if (!reps || rpe >= 10) return [word];
  const left = 10 - rpe, n = Number.isInteger(left) ? left : `${Math.floor(left)}–${Math.ceil(left)}`;
  return [word, left <= 1 ? { k: 'you could do 1 more rep' } : { k: 'you could do about {n} more reps', v: { n } }];
}

/** "4/2/1" as parts: lower in 4 s, hold 2 s, up in 1 s. */
export function tempoSay(tempo: string): Say[] {
  const [down, hold, up] = tempo.split('/');
  const out: Say[] = [];
  if (Number(down) > 0) out.push({ k: 'lower in {n} s', v: { n: down } });
  if (Number(hold) > 0) out.push({ k: 'hold {n} s', v: { n: hold } });
  if (up === 'X') out.push({ k: 'up fast' }); else if (Number(up) > 0) out.push({ k: 'up in {n} s', v: { n: up } });
  return out;
}

/** The note of a program workout in parts: the general text, what to watch in every exercise, and what to do at home. */
export function noteParts(notes: string | null | undefined): { text: string; cue: string; home: { name: string; amount: string }[] } {
  let text = (notes ?? '').trim(), cue = '';
  let home: { name: string; amount: string }[] = [];
  const h = /\s*Thuis op andere dagen: ([\s\S]+?)\.?\s*$/.exec(text);
  if (h) {
    text = text.slice(0, h.index).trim();
    home = h[1].split(/, | en (?=[^,]*\d)/).map((x) => {
      const m = /^(.+?)\s+(\d+×.*)$/.exec(x.trim());
      const name = m ? m[1] : x.trim();
      return { name: name.charAt(0).toUpperCase() + name.slice(1), amount: m ? m[2] : '' };
    }).filter((x) => x.name);
  }
  const c = /\s*Let bij elke oefening op: ([\s\S]+)$/.exec(text);
  if (c) { cue = c[1].charAt(0).toUpperCase() + c[1].slice(1).trim(); text = text.slice(0, c.index).trim(); }
  return { text, cue, home };
}
