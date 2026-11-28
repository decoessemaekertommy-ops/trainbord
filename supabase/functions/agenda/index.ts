// Trainbord: agenda-abonnement (iCalendar) per trainer, beveiligd met een geheime sleutel in de link.
import { createClient } from "npm:@supabase/supabase-js@2";

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });

const esc = (s: string) => String(s ?? "").replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
const dt = (ms: number) => new Date(ms).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
function fold(line: string): string {
  const enc = new TextEncoder(); const out: string[] = []; let cur = "";
  for (const ch of line) { if (enc.encode(cur + ch).length > 74) { out.push(cur); cur = " " + ch; } else cur += ch; }
  out.push(cur); return out.join("\r\n");
}

Deno.serve(async (req) => {
  const url = new URL(req.url);
  const t = (url.searchParams.get("t") || "").replace(/\.ics$/, "");
  if (!/^[0-9a-f]{48}$/.test(t)) return new Response("Ongeldige link", { status: 404 });
  const { data: feed } = await db.from("cal_feeds").select("trainer_id,duration_min").eq("token", t).maybeSingle();
  if (!feed) return new Response("Ongeldige link", { status: 404 });
  const since = new Date(Date.now() - 120 * 864e5).toISOString();
  const [{ data: ses }, { data: cl }] = await Promise.all([
    db.from("sessions").select("id,status,name,client_ids,planned_at,started_at,ended_at,exercises,updated_at").eq("trainer_id", feed.trainer_id).or(`planned_at.gte.${since},started_at.gte.${since}`).limit(2000),
    db.from("clients").select("id,first_name,last_name").eq("trainer_id", feed.trainer_id),
  ]);
  const nm = new Map((cl || []).map((c: any) => [c.id, [c.first_name, c.last_name].filter(Boolean).join(" ")]));
  const L: string[] = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Trainbord//Agenda//NL", "CALSCALE:GREGORIAN", "METHOD:PUBLISH",
    "X-WR-CALNAME:Trainbord", "X-WR-TIMEZONE:Europe/Brussels", "REFRESH-INTERVAL;VALUE=DURATION:PT1H", "X-PUBLISHED-TTL:PT1H"];
  const dur = (feed.duration_min || 60) * 60000;
  for (const s of ses || []) {
    const startS = s.status === "planned" ? s.planned_at : (s.started_at || s.planned_at);
    if (!startS) continue;
    const st = Date.parse(startS);
    const en = s.status === "done" && s.ended_at ? Math.max(Date.parse(s.ended_at), st + 15 * 60000) : st + dur;
    const who = (s.client_ids || []).map((id: string) => nm.get(id)).filter(Boolean);
    const kind = who.length >= 2 ? "Duo" : "PT";
    const title = `${kind}: ${who.join(" & ") || "klant"}${s.name ? " · " + s.name : ""}`;
    const ex = Array.isArray(s.exercises) ? s.exercises.map((e: any) => e && e.n).filter(Boolean) : [];
    const desc = [s.name ? "Workout: " + s.name : "", ex.length ? "Oefeningen:\n" + ex.map((x: string) => "• " + x).join("\n") : "", s.status === "done" ? "Afgewerkt" : ""].filter(Boolean).join("\n\n");
    L.push("BEGIN:VEVENT", `UID:${s.id}@trainbord`, `DTSTAMP:${dt(Date.parse(s.updated_at || startS))}`, `DTSTART:${dt(st)}`, `DTEND:${dt(en)}`,
      fold("SUMMARY:" + esc(title)), fold("DESCRIPTION:" + esc(desc)), "STATUS:CONFIRMED", "TRANSP:OPAQUE", "END:VEVENT");
  }
  L.push("END:VCALENDAR");
  return new Response(L.join("\r\n") + "\r\n", { headers: { "Content-Type": "text/calendar; charset=utf-8", "Cache-Control": "private, max-age=300", "Content-Disposition": "inline; filename=trainbord.ics" } });
});
