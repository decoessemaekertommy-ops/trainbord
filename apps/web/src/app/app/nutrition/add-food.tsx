'use client';
import { TextMorph } from '@/components/motion';
import { t as tr, useT } from '@/lib/i18n';
import { type InputUnit, NUTRIENTS, scaleAll, toBasis, unitsFor } from '@trainbord/core/nutrition';
import { useEffect, useRef, useState } from 'react';
import { ATTRIBUTION, FOOD_COLS, type Food, type Item, MEALS, type Meal, fmt, lookup, searchLocal } from '@/lib/nutrition';
import { supabase } from '@/lib/supabase';

const LABEL: Record<(typeof NUTRIENTS)[number], [string, string]> = {
  kcal: ['Calories', 'kcal'], protein_g: ['Protein', 'g'], carbs_g: ['Carbohydrates', 'g'], fat_g: ['Fat', 'g'],
  sat_fat_g: ['Saturated fat', 'g'], sugars_g: ['Sugars', 'g'], fiber_g: ['Fibre', 'g'], salt_g: ['Salt', 'g'],
};
const SOURCE = { nevo: 'NEVO (RIVM)', off: 'Open Food Facts', usda: 'USDA', custom: 'Your food' } as const;

import { Modal } from '@/components/modal';
import { SubmitButton } from '@/components/submit-button';
import { StarIcon } from '@/components/icons';

export { Modal };

type Tab = 'search' | 'recent' | 'favorites' | 'scan' | 'own';

/** Find a food (search, recent, favourites, barcode or your own), then choose the amount. */
export function AddFood({ day, meal, athleteId, onClose, onAdded }: { day: string; meal: Meal; athleteId: string; onClose: () => void; onAdded: () => void }) {
  const tx = useT();
  const [tab, setTab] = useState<Tab>('search');
  const [food, setFood] = useState<Food | null>(null);
  const [barcode, setBarcode] = useState('');
  const mealName = MEALS.find((m) => m.k === meal)?.n ?? '';

  return (
    <Modal title={food ? food.name : tx('Add to {a}', { a: mealName.toLowerCase() })} onClose={onClose}>
      {food ? (
        <Amount food={food} day={day} meal={meal} athleteId={athleteId} onBack={() => setFood(null)} onDone={onAdded} />
      ) : (
        <>
          <div role="tablist" aria-label={tx('How to find the food')} className="-mx-1 flex gap-1 overflow-x-auto pb-1">
            {([['search', tx('Search')], ['recent', tx('Recent')], ['favorites', tx('Favourites')], ['scan', tx('Scan barcode')], ['own', tx('Own food')]] as [Tab, string][]).map(([k, l]) => (
              <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}
                className={`min-h-10 whitespace-nowrap rounded-md px-3 text-sm ${tab === k ? 'bg-raised font-semibold' : 'text-muted hover:text-ink'}`}>{tx(l)}</button>
            ))}
          </div>
          <div className="mt-4">
            {tab === 'search' && <Search onPick={setFood} />}
            {tab === 'recent' && <Saved kind="recent" onPick={setFood} />}
            {tab === 'favorites' && <Saved kind="favorites" athleteId={athleteId} onPick={setFood} />}
            {tab === 'scan' && <Scan onFound={setFood} onMissing={(code) => { setBarcode(code); setTab('own'); }} />}
            {tab === 'own' && <OwnFood barcode={barcode} onCreated={setFood} />}
          </div>
          <p className="mt-5 text-xs text-muted">{tx(ATTRIBUTION)}</p>
        </>
      )}
    </Modal>
  );
}

function FoodList({ foods, onPick, empty }: { foods: Food[]; onPick: (f: Food) => void; empty: string }) {
  const tx = useT();
  if (!foods.length) return <p className="py-6 text-center text-sm text-muted">{empty}</p>;
  return (
    <ul className="divide-y divide-line">
      {foods.map((f) => (
        <li key={f.id}>
          <button onClick={() => onPick(f)} className="flex w-full items-center justify-between gap-4 py-3 text-left hover:bg-raised/60">
            <span className="min-w-0">
              <span className="block truncate font-semibold">{f.name}</span>
              <span className="block truncate text-sm text-muted">{[f.brand, SOURCE[f.source]].filter(Boolean).join(' · ')}</span>
            </span>
            <span className="shrink-0 text-right text-sm tabular-nums">
              <span className="font-semibold">{fmt(f.kcal)}</span> <span className="text-muted">{tx('kcal / 100')}{' '}{f.basis}</span>
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}

function Search({ onPick }: { onPick: (f: Food) => void }) {
  const tx = useT();
  const [q, setQ] = useState('');
  const [foods, setFoods] = useState<Food[] | null>(null);
  const [state, setState] = useState<{ loading?: boolean; error?: string; note?: string }>({});

  async function run(e: React.FormEvent) {
    e.preventDefault();
    const term = q.trim();
    if (term.length < 2) return setState({ error: tx('Type at least 2 letters.') });
    setState({ loading: true });
    const local = await searchLocal(term);
    setFoods(local);
    const res = await lookup({ q: term });
    const byId = new Map([...local, ...(res.foods ?? [])].map((f) => [f.id, f]));
    setFoods([...byId.values()]);
    setState({ error: res.error && !local.length ? res.error : undefined, note: res.warnings?.length ? tx('Some sources did not answer; results may be incomplete.') : undefined });
  }

  return (
    <>
      <form onSubmit={run} className="flex gap-2" role="search">
        <input value={q} onChange={(e) => setQ(e.target.value)} autoFocus maxLength={80} placeholder={tx('e.g. oats, banana, skyr')} aria-label={tx('Search foods')} className="field flex-1" />
        <SubmitButton className="btn btn-primary" busy={state.loading}>{state.loading ? tx('Searching…') : tx('Search')}</SubmitButton>
      </form>
      {state.error && <p role="alert" className="mt-3 text-sm text-danger">{state.error}</p>}
      {state.note && <p className="mt-3 text-sm text-muted">{state.note}</p>}
      <div className="mt-3">
        {foods && <FoodList foods={foods} onPick={onPick} empty={state.loading ? tx('Searching NEVO, Open Food Facts and USDA…') : tx('Nothing found. Try another word, or add it as your own food.')} />}
      </div>
    </>
  );
}

function Saved({ kind, athleteId, onPick }: { kind: 'recent' | 'favorites'; athleteId?: string; onPick: (f: Food) => void }) {
  const tx = useT();
  const [foods, setFoods] = useState<Food[] | null>(null);
  useEffect(() => {
    (async () => {
      if (kind === 'favorites') {
        const { data } = await supabase.from('favorite_foods').select(`foods(${FOOD_COLS})`).eq('athlete_id', athleteId!).order('created_at', { ascending: false });
        setFoods((data ?? []).map((r) => r.foods as unknown as Food).filter(Boolean));
      } else {
        const { data } = await supabase.from('food_diary_items').select(`food_id, foods(${FOOD_COLS})`).order('created_at', { ascending: false }).limit(80);
        const seen = new Map<string, Food>();
        for (const r of data ?? []) if (r.foods && !seen.has(r.food_id)) seen.set(r.food_id, r.foods as unknown as Food);
        setFoods([...seen.values()].slice(0, 20));
      }
    })();
  }, [kind, athleteId]);
  if (!foods) return <p className="py-6 text-center text-sm text-muted">{tx('Loading…')}</p>;
  return <FoodList foods={foods} onPick={onPick} empty={kind === 'recent' ? tx('Foods you log appear here.') : tx('Tap the star on a food to keep it here.')} />;
}

/** Camera scanner: the browser's BarcodeDetector where it exists, otherwise ZXing. A code can also be typed. */
function Scan({ onFound, onMissing }: { onFound: (f: Food) => void; onMissing: (code: string) => void }) {
  const tx = useT();
  const video = useRef<HTMLVideoElement>(null);
  const [code, setCode] = useState('');
  const [state, setState] = useState<{ busy?: boolean; error?: string; missing?: string }>({});
  const done = useRef(false);

  async function find(c: string) {
    const digits = c.replace(/\D/g, '');
    if (digits.length < 6) return setState({ error: tx('A barcode has at least 6 digits.') });
    setState({ busy: true });
    const { data: cached } = await supabase.from('foods').select(FOOD_COLS).eq('barcode', digits).limit(1).maybeSingle();
    if (cached) return onFound(cached);
    const res = await lookup({ barcode: digits });
    if (res.error) return setState({ error: res.error });
    if (res.foods?.[0]) return onFound(res.foods[0]);
    setState({ missing: digits });
  }

  useEffect(() => {
    let stop = () => {};
    (async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
        if (!video.current) return stream.getTracks().forEach((t) => t.stop());
        video.current.srcObject = stream;
        await video.current.play();
        const BD = (window as unknown as { BarcodeDetector?: new (o: object) => { detect: (v: HTMLVideoElement) => Promise<{ rawValue: string }[]> } }).BarcodeDetector;
        if (BD) {
          const det = new BD({ formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e'] });
          const t = setInterval(async () => {
            if (done.current || !video.current) return;
            const r = await det.detect(video.current).catch(() => []);
            if (r[0]?.rawValue && !done.current) { done.current = true; setCode(r[0].rawValue); find(r[0].rawValue); }
          }, 350);
          stop = () => { clearInterval(t); stream.getTracks().forEach((x) => x.stop()); };
        } else {
          const { BrowserMultiFormatReader } = await import('@zxing/browser');
          const ctl = await new BrowserMultiFormatReader().decodeFromVideoElement(video.current, (res) => {
            if (res && !done.current) { done.current = true; setCode(res.getText()); find(res.getText()); }
          });
          stop = () => { ctl.stop(); stream.getTracks().forEach((x) => x.stop()); };
        }
      } catch {
        setState((s) => ({ ...s, error: tx('The camera could not be opened. Allow camera access, or type the barcode below.') }));
      }
    })();
    return () => stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <>
      <div className="relative overflow-hidden rounded-md bg-black">
        <video ref={video} muted playsInline className="aspect-[4/3] w-full object-cover" aria-label={tx('Camera preview')} />
        <div className="pointer-events-none absolute inset-x-10 top-1/2 h-0.5 -translate-y-1/2 bg-ember/80" aria-hidden="true" />
      </div>
      <form onSubmit={(e) => { e.preventDefault(); find(code); }} className="mt-3 flex gap-2">
        <input value={code} onChange={(e) => setCode(e.target.value)} inputMode="numeric" placeholder={tx('Or type the barcode (EAN)')} aria-label={tx('Barcode')} className="field flex-1" />
        <SubmitButton className="btn btn-quiet" busy={state.busy}>{state.busy ? tx('Looking up…') : tx('Look up')}</SubmitButton>
      </form>
      {state.error && <p role="alert" className="mt-3 text-sm text-danger">{state.error}</p>}
      {state.missing && (
        <div className="mt-3 rounded-md bg-raised p-4 text-sm">
          <p>{tx('Barcode')}{' '}{state.missing} {tx('is not in Open Food Facts yet.')}</p>
          <button onClick={() => onMissing(state.missing!)} className="btn btn-primary mt-3">{tx('Add it yourself')}</button>
        </div>
      )}
    </>
  );
}

/** A food the user enters from the label. Empty fields stay empty: nothing is filled in for them. */
function OwnFood({ barcode, onCreated }: { barcode: string; onCreated: (f: Food) => void }) {
  const tx = useT();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function save(form: FormData) {
    const name = String(form.get('name') ?? '').trim();
    if (!name) return setError(tx('Give the food a name.'));
    const n = (k: string, max = 100) => {
      const raw = String(form.get(k) ?? '').trim().replace(',', '.');
      if (!raw) return null;
      const v = Number(raw);
      if (!Number.isFinite(v) || v < 0 || v > max) throw new Error(k);
      return v;
    };
    let row;
    try {
      const code = String(form.get('barcode') ?? '').replace(/\D/g, '');
      row = {
        source: 'custom' as const, created_by: (await supabase.auth.getSession()).data.session!.user.id,
        name, brand: String(form.get('brand') ?? '').trim() || null, basis: form.get('basis') === 'ml' ? 'ml' : 'g',
        barcode: code.length >= 6 ? code : null,
        kcal: n('kcal', 1000), protein_g: n('protein_g'), carbs_g: n('carbs_g'), fat_g: n('fat_g'), sat_fat_g: n('sat_fat_g'),
        sugars_g: n('sugars_g'), fiber_g: n('fiber_g'), salt_g: n('salt_g'), serving_size: n('serving_size', 5000),
      };
    } catch { return setError(tx('Check the numbers: per 100, calories 0–1000 and nutrients 0–100.')); }
    if (row.kcal == null) return setError(tx('Enter at least the calories per 100.'));
    setBusy(true);
    const { data, error } = await supabase.from('foods').insert(row).select(FOOD_COLS).single();
    setBusy(false);
    if (error) return setError(error.code === '23505' ? tx('You already have a food with this name and brand.') : tx('The food could not be saved.'));
    onCreated(data);
  }
  const field = (name: string, label: string) => (
    <label key={name}><span className="mb-1 block text-xs text-muted">{tx(label)}</span><input name={name} inputMode="decimal" className="field min-h-10" /></label>
  );
  return (
    <form action={save} className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="sm:col-span-2"><span className="mb-1 block text-sm">{tx('Name')}</span><input name="name" required maxLength={200} className="field" /></label>
        <label><span className="mb-1 block text-sm">{tx('Brand (optional)')}</span><input name="brand" maxLength={200} className="field" /></label>
        <label><span className="mb-1 block text-sm">{tx('Barcode (optional)')}</span><input name="barcode" defaultValue={barcode} inputMode="numeric" className="field" /></label>
      </div>
      <fieldset>
        <legend className="mb-2 text-sm">{tx('Values per 100')}{' '}<select name="basis" className="field ml-1 inline-block min-h-8 w-auto px-2 py-0 text-sm"><option value="g">g</option><option value="ml">{tx('ml')}</option></select> {tx('— leave empty what the label does not say')}</legend>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {field('kcal', tx('Calories (kcal)'))}{field('protein_g', tx('Protein (g)'))}{field('carbs_g', tx('Carbohydrates (g)'))}{field('fat_g', tx('Fat (g)'))}
          {field('sat_fat_g', tx('Saturated fat (g)'))}{field('sugars_g', tx('Sugars (g)'))}{field('fiber_g', tx('Fibre (g)'))}{field('salt_g', tx('Salt (g)'))}
          {field('serving_size', tx('One portion (g/ml)'))}
        </div>
      </fieldset>
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
      <SubmitButton className="btn btn-primary" busy={busy}>{busy ? tx('Saving…') : tx('Save and continue')}</SubmitButton>
    </form>
  );
}

/** Choose the amount (portion buttons, g/kg or ml/l) and see the values before adding. Also used to edit a logged item. */
export function Amount({ food, day, meal, athleteId, item, onBack, onDone }: {
  food: Food; day: string; meal: Meal; athleteId: string; item?: Item; onBack?: () => void; onDone: () => void;
}) {
  const tx = useT();
  const [amount, setAmount] = useState(item ? String(item.amount) : String(food.serving_size ?? 100));
  const [unit, setUnit] = useState<InputUnit>(food.basis as InputUnit);
  const [m, setM] = useState<Meal>(item?.meal ?? meal);
  const [fav, setFav] = useState<boolean | null>(null);
  const [portions, setPortions] = useState<{ label: string; amount: number }[]>([]);
  const [micro, setMicro] = useState<{ nutrient: string; amount: number; unit: string }[]>([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    (async () => {
      const [f, p, n] = await Promise.all([
        supabase.from('favorite_foods').select('food_id').eq('athlete_id', athleteId).eq('food_id', food.id).maybeSingle(),
        supabase.from('food_portions').select('label, amount').eq('food_id', food.id),
        supabase.from('food_nutrients').select('nutrient, amount, unit').eq('food_id', food.id),
      ]);
      setFav(!!f.data); setPortions(p.data ?? []); setMicro(n.data ?? []);
    })();
  }, [athleteId, food.id]);

  const base = toBasis(Number(amount.replace(',', '.')), unit, food.basis as 'g' | 'ml');
  const values = base ? scaleAll(food, base) : null;

  async function toggleFav() {
    const next = !fav; setFav(next);
    const q = next
      ? supabase.from('favorite_foods').insert({ athlete_id: athleteId, food_id: food.id })
      : supabase.from('favorite_foods').delete().eq('athlete_id', athleteId).eq('food_id', food.id);
    if ((await q).error) setFav(!next);
  }

  async function submit() {
    if (!base || base > 10000) return setError(tx('Enter an amount between 0 and 10,000 {a}.', { a: food.basis }));
    setBusy(true); setError('');
    const { error } = item
      ? await supabase.from('food_diary_items').update({ amount: base, unit: food.basis, meal: m }).eq('id', item.id)
      : await supabase.rpc('add_diary_item', { p_day: day, p_meal: m, p_food: food.id, p_amount: base, p_unit: food.basis });
    setBusy(false);
    if (error) return setError(tx('It could not be saved. Try again.'));
    onDone();
  }

  async function remove() {
    if (!item) return;
    setBusy(true);
    const { error } = await supabase.from('food_diary_items').delete().eq('id', item.id);
    setBusy(false);
    if (error) return setError(tx('It could not be removed.'));
    onDone();
  }

  const quick = [...(food.serving_size && !portions.length ? [{ label: food.serving_label || tx('One portion'), amount: Number(food.serving_size) }] : []), ...portions,
    { label: `100 ${food.basis}`, amount: 100 }];

  return (
    <>
      <div className="flex items-start justify-between gap-4">
        <p className="text-sm text-muted">{[food.brand, SOURCE[food.source], food.barcode].filter(Boolean).join(' · ')}</p>
        {fav != null && (
          <button onClick={toggleFav} aria-pressed={fav} className={`inline-flex shrink-0 items-center gap-1.5 text-sm ${fav ? 'text-ember' : 'text-muted hover:text-ink'}`}>
            <StarIcon filled={fav} />{fav ? tx('Favourite') : tx('Add to favourites')}
          </button>
        )}
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {quick.map((p) => (
          <button key={tx(p.label)} type="button" onClick={() => { setAmount(String(p.amount)); setUnit(food.basis as InputUnit); }}
            className="rounded-md border border-line px-3 py-1.5 text-sm hover:border-muted">{tx(p.label)} <span className="text-muted">({fmt(p.amount)} {food.basis})</span></button>
        ))}
      </div>

      <div className="mt-4 grid grid-cols-[1fr_96px] gap-2 sm:grid-cols-[1fr_96px_1.2fr]">
        <label><span className="mb-1 block text-sm">{tx('Amount')}</span>
          <input value={amount} onChange={(e) => setAmount(e.target.value)} inputMode="decimal" className="field" aria-invalid={!base} />
        </label>
        <label><span className="mb-1 block text-sm">{tx('Unit')}</span>
          <select value={unit} onChange={(e) => setUnit(e.target.value as InputUnit)} className="field">{unitsFor(food.basis as 'g' | 'ml').map((u) => <option key={u}>{u}</option>)}</select>
        </label>
        <label className="col-span-2 sm:col-span-1"><span className="mb-1 block text-sm">{tx('Meal')}</span>
          <select value={m} onChange={(e) => setM(e.target.value as Meal)} className="field">{MEALS.map((x) => <option key={x.k} value={x.k}>{tx(x.n)}</option>)}</select>
        </label>
      </div>

      <table className="mt-5 w-full text-sm">
        <thead className="text-muted"><tr><th className="pb-2 text-left font-medium">{tx('Nutrient')}</th><th className="pb-2 text-right font-medium">{tx('Per 100')}{' '}{food.basis}</th><th className="pb-2 text-right font-medium">{tx('This amount')}</th></tr></thead>
        <tbody className="divide-y divide-line tabular-nums">
          {NUTRIENTS.map((k) => (
            <tr key={k}>
              <td className="py-1.5">{tr(LABEL[k][0])}</td>
              <td className="py-1.5 text-right text-muted">{fmt(food[k] as number | null, 2)}{food[k] != null ? ` ${tx(LABEL[k][1])}` : ''}</td>
              <td className="py-1.5 text-right font-semibold">{values ? fmt(values[k], k === 'salt_g' ? 2 : 1) : '–'}{values?.[k] != null ? ` ${tx(LABEL[k][1])}` : ''}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {NUTRIENTS.some((k) => food[k] == null) && <p className="mt-2 text-xs text-muted">{tx('– means the source gives no value. It is left empty instead of guessed.')}</p>}
      {micro.length > 0 && (
        <details className="mt-3 text-sm">
          <summary className="cursor-pointer text-muted">{tx('Vitamins and minerals (per 100')}{' '}{food.basis})</summary>
          <ul className="mt-2 grid grid-cols-2 gap-x-6 gap-y-1">{micro.map((x) => <li key={x.nutrient} className="flex justify-between"><span>{x.nutrient.replace(/_/g, ' ')}</span><span className="tabular-nums">{fmt(x.amount, 2)} {x.unit}</span></li>)}</ul>
        </details>
      )}

      {error && <p role="alert" className="mt-4 text-sm text-danger">{error}</p>}
      <div className="mt-6 flex flex-wrap items-center gap-3">
        <button onClick={submit} disabled={busy || !base} className="btn btn-primary"><TextMorph>{busy ? tx('Saving…') : item ? tx('Save changes') : tx('Add to {a}', { a: tx(MEALS.find((x) => x.k === m)?.n ?? '').toLowerCase() })}</TextMorph></button>
        {onBack && <button onClick={onBack} className="btn btn-quiet">{tx('Back')}</button>}
        {item && <button onClick={remove} disabled={busy} className="btn btn-quiet ml-auto text-danger">{tx('Remove')}</button>}
      </div>
    </>
  );
}
