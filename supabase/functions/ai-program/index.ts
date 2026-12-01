// Trainbord: AI program draft. Asks Claude for a training program, checks and clamps every value,
// stores the result as a draft in public.ai_generations and returns it. It never creates a program:
// a person reviews and edits the draft and saves it themselves.
// - Signed-in users only. The Anthropic key stays here as a secret (ANTHROPIC_API_KEY).
// - Athlete context is read with the caller's own rights (RLS), so a coach only gets their own athletes.
// - Rate limit: 10 drafts per hour and 30 per day per user, counted from ai_generations.
import { createClient } from "npm:@supabase/supabase-js@2";

const URL_ = Deno.env.get("SUPABASE_URL")!;
const ANON = Deno.env.get("SUPABASE_ANON_KEY")!;
const admin = createClient(URL_, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const KEY = Deno.env.get("ANTHROPIC_API_KEY") ?? "";
const MODEL = "claude-sonnet-5-5";
const ORIGINS = ["https://decoessemaekertommy-ops.github.io", "http://localhost:3000"];
const KINDS = ["strength", "run", "hybrid", "conditioning", "mobility", "other"] as const;
const PER_HOUR = 10, PER_DAY = 30;

type Item = { name: string; sets: number | null; reps_min: number | null; reps_max: number | null; duration_s: number | null;
  distance_m: number | null; rest_s: number | null; rpe: number | null; notes: string };
type Session = { day: number; title: string; kind: string; est_minutes: number; notes: string; items: Item[] };
type Week = { week: number; volume: number; focus: string };
type Draft = { title: string; summary: string; kind: string; sessions: Session[]; weeks: Week[]; safety_notes: string[] };

// ---------- output schema (structured outputs: no min/max, additionalProperties false everywhere) ----------
const int = { anyOf: [{ type: "integer" }, { type: "null" }] };
const numN = { anyOf: [{ type: "number" }, { type: "null" }] };
const obj = (properties: Record<string, unknown>) => ({ type: "object", properties, required: Object.keys(properties), additionalProperties: false });
const SCHEMA = obj({
  title: { type: "string", description: "Short program name, max 60 characters" },
  summary: { type: "string", description: "2-4 sentences: who it is for, how it progresses" },
  kind: { type: "string", enum: KINDS },
  sessions: { type: "array", description: "The weekly template: one entry per training day", items: obj({
    day: { type: "integer", description: "1 = Monday ... 7 = Sunday" },
    title: { type: "string" },
    kind: { type: "string", enum: KINDS },
    est_minutes: { type: "integer" },
    notes: { type: "string", description: "Warm-up and intent of the session, short" },
    items: { type: "array", items: obj({
      name: { type: "string", description: "Common English exercise name, e.g. 'Back squat', 'Easy run'" },
      sets: int, reps_min: int, reps_max: int,
      duration_s: int, distance_m: numN, rest_s: int,
      rpe: { ...numN, description: "Target effort 1-10" },
      notes: { type: "string" },
    }) },
  }) },
  weeks: { type: "array", description: "One entry per week, in order", items: obj({
    week: { type: "integer" },
    volume: { type: "number", description: "Volume relative to the template: 1.0 = as written, 0.6 = deload" },
    focus: { type: "string", description: "One short sentence for the athlete" },
  }) },
  safety_notes: { type: "array", items: { type: "string" } },
});

// ---------- validation: everything the model returns is clamped or dropped ----------
const str = (v: unknown, max: number, dflt = "") => (typeof v === "string" ? v.trim().slice(0, max) : dflt);
const n = (v: unknown, lo: number, hi: number, round = true): number | null => {
  if (typeof v !== "number" || !Number.isFinite(v)) return null;
  const x = Math.min(hi, Math.max(lo, v));
  return round ? Math.round(x) : Math.round(x * 10) / 10;
};
const kind = (v: unknown) => (KINDS as readonly string[]).includes(v as string) ? (v as string) : "other";

export function clean(raw: any, want: { weeks: number; days: number; minutes: number; level: string }): Draft {
  const maxRpe = want.level === "beginner" ? 8 : 9;
  const seen = new Set<number>();
  const sessions: Session[] = (Array.isArray(raw?.sessions) ? raw.sessions : []).flatMap((s: any) => {
    const day = Number.isInteger(s?.day) && s.day >= 1 && s.day <= 7 ? (s.day as number) : null;
    if (!day || seen.has(day)) return [];
    const items: Item[] = (Array.isArray(s?.items) ? s.items : []).slice(0, 15).flatMap((i: any) => {
      const name = str(i?.name, 120);
      if (!name) return [];
      let lo = n(i?.reps_min, 1, 50), hi = n(i?.reps_max, 1, 50);
      if (lo != null && hi != null && hi < lo) [lo, hi] = [hi, lo];
      return [{ name, sets: n(i?.sets, 1, 10), reps_min: lo, reps_max: hi ?? lo, duration_s: n(i?.duration_s, 5, 14400),
        distance_m: n(i?.distance_m, 10, 50000), rest_s: n(i?.rest_s, 0, 600), rpe: n(i?.rpe, 1, maxRpe, false), notes: str(i?.notes, 300) }];
    });
    if (!items.length) return [];
    seen.add(day);
    return [{ day, title: str(s?.title, 120) || `Day ${day}`, kind: kind(s?.kind), est_minutes: n(s?.est_minutes, 10, Math.max(20, want.minutes + 15)) ?? want.minutes,
      notes: str(s?.notes, 600), items }];
  }).slice(0, want.days).sort((a: Session, b: Session) => a.day - b.day);
  // volume: one entry per requested week, never more than +10% on the week before, deloads allowed
  const given: any[] = Array.isArray(raw?.weeks) ? raw.weeks : [];
  const weeks: Week[] = [];
  for (let w = 1; w <= want.weeks; w++) {
    const g = given.find((x) => x?.week === w) ?? given[w - 1];
    const prev = weeks[w - 2]?.volume ?? 1;
    const v = n(g?.volume, 0.5, 1.2, false) ?? 1;
    weeks.push({ week: w, volume: Math.min(v, Math.round((prev + 0.1) * 10) / 10), focus: str(g?.focus, 200) });
  }
  return {
    title: str(raw?.title, 120) || "AI program", summary: str(raw?.summary, 1500), kind: kind(raw?.kind), sessions, weeks,
    safety_notes: (Array.isArray(raw?.safety_notes) ? raw.safety_notes : []).map((s: unknown) => str(s, 240)).filter(Boolean).slice(0, 5),
  };
}

const DAYS = ["", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const SYSTEM = `You are an experienced strength and endurance coach writing a training program draft for the Trainbord app.
A human (the coach or the athlete) will review and edit it before anyone trains with it.
Rules:
- Fit the athlete: level, available days, session length, equipment and limitations. Never use equipment they do not have.
- Be conservative. Beginners: few exercises, RPE 6-7, simple movements. Increase volume by at most 10% per week and plan a lighter week every 3-5 weeks.
- Use effort (RPE) for loads, never kilograms. For runs use duration or distance with an easy/moderate/hard description in notes.
- Every session starts with a short warm-up item and ends with a cool-down item.
- Limitations: work around them and add a safety note. Never diagnose, never name a medical condition the athlete did not name. If something sounds like pain or injury, the safety note advises checking with a physiotherapist or doctor.
- Write title, notes, focus and safety notes in the language the request uses (Dutch if the request is in Dutch).
- weeks must have exactly the requested number of entries.`;

function prompt(r: Req, a: any | null, maxes: { exercise_name: string; kg: number }[]) {
  const p: string[] = [];
  if (a) {
    p.push(`Athlete: ${a.first_name ?? ""}`.trim());
    if (a.sport) p.push(`Main sport: ${a.sport}`);
    if (a.level) p.push(`Level: ${a.level}`);
    if (a.goal) p.push(`Goal (profile): ${a.goal}`);
    if (a.training_days?.length) p.push(`Usually trains on: ${a.training_days.map((d: number) => DAYS[d]).join(", ")}`);
    if (a.equipment?.length) p.push(`Equipment available: ${a.equipment.join(", ")}`);
    if (a.limitations) p.push(`Limitations (as written by them): ${a.limitations}`);
    if (maxes.length) p.push(`Known 1RMs: ${maxes.map((m) => `${m.exercise_name} ${m.kg} kg`).join(", ")}`);
  }
  p.push(`Program length: ${r.weeks} weeks`, `Sessions per week: ${r.days}`, `Minutes per session: about ${r.minutes}`);
  if (r.kind) p.push(`Program type: ${r.kind}`);
  if (r.goal) p.push(`Request: ${r.goal}`);
  if (r.extra) p.push(`Extra wishes: ${r.extra}`);
  return p.join("\n");
}

type Req = { athlete_id: string | null; goal: string; weeks: number; days: number; minutes: number; kind: string; extra: string };

Deno.serve(async (req) => {
  const origin = req.headers.get("origin") ?? "";
  const cors = {
    "Access-Control-Allow-Origin": ORIGINS.includes(origin) ? origin : ORIGINS[0],
    "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin",
  };
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });
  if (req.method !== "POST") return json({ error: "Use POST." }, 405);

  const auth = req.headers.get("authorization") ?? "";
  const { data: who } = await admin.auth.getUser(auth.replace(/^Bearer\s+/i, ""));
  const uid = who?.user?.id;
  if (!uid) return json({ error: "Sign in again." }, 401);
  if (!KEY) return json({ error: "The AI assistant is not set up yet: the ANTHROPIC_API_KEY secret is missing.", code: "not_configured" }, 503);

  let body: any;
  try { body = await req.json(); } catch { return json({ error: "The request is not valid." }, 400); }
  const r: Req = {
    athlete_id: typeof body?.athlete_id === "string" && /^[0-9a-f-]{36}$/i.test(body.athlete_id) ? body.athlete_id : null,
    goal: str(body?.goal, 300), weeks: n(body?.weeks, 1, 12) ?? 4, days: n(body?.days, 1, 7) ?? 3,
    minutes: n(body?.minutes, 15, 180) ?? 60, kind: (KINDS as readonly string[]).includes(body?.kind) ? body.kind : "", extra: str(body?.extra, 500),
  };
  if (r.goal.length < 3) return json({ error: "Describe the goal in a few words." }, 400);

  // rate limit
  const since = (ms: number) => new Date(Date.now() - ms).toISOString();
  const [h, d] = await Promise.all([
    admin.from("ai_generations").select("id", { count: "exact", head: true }).eq("user_id", uid).gte("created_at", since(3600e3)),
    admin.from("ai_generations").select("id", { count: "exact", head: true }).eq("user_id", uid).gte("created_at", since(86400e3)),
  ]);
  if ((h.count ?? 0) >= PER_HOUR || (d.count ?? 0) >= PER_DAY)
    return json({ error: `You reached the limit (${PER_HOUR} per hour, ${PER_DAY} per day). Try again later.`, code: "rate_limited" }, 429);

  // athlete context with the caller's own rights
  const user = createClient(URL_, ANON, { auth: { persistSession: false }, global: { headers: { Authorization: auth } } });
  const cols = "id, first_name, sport, level, goal, training_days, session_minutes, equipment, limitations";
  const { data: athlete } = r.athlete_id
    ? await user.from("athletes").select(cols).eq("id", r.athlete_id).maybeSingle()
    : await user.from("athletes").select(cols).eq("user_id", uid).maybeSingle();
  if (r.athlete_id && !athlete) return json({ error: "That athlete was not found." }, 404);
  const { data: maxes } = athlete
    ? await user.from("training_maxes").select("exercise_name, kg").eq("athlete_id", athlete.id).limit(12)
    : { data: [] };

  const { data: row, error: insErr } = await admin.from("ai_generations")
    .insert({ user_id: uid, athlete_id: athlete?.id ?? null, request: r, model: MODEL }).select("id").single();
  if (insErr) return json({ error: "Could not start the draft.", detail: insErr.message }, 500);
  const fail = async (msg: string, status: number, detail?: string) => {
    await admin.from("ai_generations").update({ status: "error", error: (detail ?? msg).slice(0, 500) }).eq("id", row.id);
    return json({ error: msg }, status);
  };

  try {
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "x-api-key": KEY, "anthropic-version": "2026-10-21", "content-type": "application/json" },
      body: JSON.stringify({
        model: MODEL, max_tokens: 8000, system: SYSTEM,
        messages: [{ role: "user", content: prompt(r, athlete, (maxes ?? []) as any) }],
        output_config: { format: { type: "json_schema", schema: SCHEMA } },
      }),
    });
    const out = await res.json().catch(() => null);
    if (!res.ok) {
      const msg = res.status === 401 ? "The Anthropic API key is not valid." : res.status === 429 || res.status === 529 ? "Claude is busy. Try again in a minute." : "Claude could not make a draft.";
      return await fail(msg, 502, `${res.status} ${JSON.stringify(out?.error ?? out).slice(0, 300)}`);
    }
    const text = (out?.content ?? []).filter((b: any) => b.type === "text").map((b: any) => b.text).join("");
    let raw: unknown;
    try { raw = JSON.parse(text); } catch { return await fail("Claude returned something that is not a program. Try again.", 502, text.slice(0, 300)); }
    const draft = clean(raw, { weeks: r.weeks, days: r.days, minutes: r.minutes, level: athlete?.level ?? "" });
    if (!draft.sessions.length) return await fail("The draft had no usable sessions. Try again with a clearer goal.", 502);
    await admin.from("ai_generations").update({ status: "ok", draft, input_tokens: out?.usage?.input_tokens ?? null, output_tokens: out?.usage?.output_tokens ?? null }).eq("id", row.id);
    return json({ id: row.id, draft, athlete: athlete ? { id: athlete.id, first_name: athlete.first_name } : null });
  } catch (e) {
    return await fail("Claude could not be reached. Try again in a moment.", 502, String((e as Error)?.message ?? e));
  }
});
