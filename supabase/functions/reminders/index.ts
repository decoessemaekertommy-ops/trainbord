// Trainbord: reminders. Called every 5 minutes by pg_cron (job trainbord-reminders) with a shared secret.
// due_reminders() decides who gets what (and claims it, so nothing is sent twice), due_notifications() hands over
// new messages such as class bookings and waitlist places; this sends the pushes
// and removes subscriptions the push service says are gone. Keys come from Vault via push_config().
import { createClient } from "npm:@supabase/supabase-js@2";
import { send } from "./webpush.ts";

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const BASE = "/trainbord/v2";
const ORIGINS = ["https://trainbord.github.io", "https://decoessemaekertommy-ops.github.io", "http://localhost:3000"];

Deno.serve(async (req) => {
  const origin = req.headers.get("origin") ?? "";
  const cors = { "Access-Control-Allow-Origin": ORIGINS.includes(origin) ? origin : ORIGINS[0], "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info", "Access-Control-Allow-Methods": "POST, OPTIONS", "Vary": "Origin" };
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });
  const { data: cfg, error: cfgErr } = await db.rpc("push_config");
  if (cfgErr || !cfg?.reminders_cron || !cfg?.vapid_private) return json({ error: "Push keys are missing." }, 500);
  const vapid = { publicKey: cfg.vapid_public, privateKey: cfg.vapid_private, subject: "mailto:decoessemaekertommy@gmail.com" };

  // a signed-in user asking for a test notification on their own devices
  if (req.headers.get("x-cron-secret") == null) {
    const token = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
    const { data: who } = await db.auth.getUser(token);
    if (!who?.user) return json({ error: "Sign in again." }, 401);
    const { data: subs } = await db.from("push_subscriptions").select("id, endpoint, p256dh, auth").eq("user_id", who.user.id);
    if (!subs?.length) return json({ error: "Reminders are not turned on for this device." }, 404);
    const results = await Promise.all(subs.map(async (s) => {
      try { return await send(s, { title: "Trainbord", body: "Reminders work on this device.", url: BASE + "/app", tag: "test" }, vapid, 600); }
      catch (e) { console.error("test push", e); return 0; }
    }));
    const gone = subs.filter((_, i) => results[i] === 404 || results[i] === 410).map((s) => s.id);
    if (gone.length) await db.from("push_subscriptions").delete().in("id", gone);
    const ok = results.filter((r) => r >= 200 && r < 300).length;
    return ok ? json({ sent: ok }) : json({ error: "The notification could not be delivered. Turn reminders off and on again.", statuses: results }, 502);
  }
  if (req.headers.get("x-cron-secret") !== cfg.reminders_cron) return json({ error: "Not allowed." }, 401);

  const [r, n] = await Promise.all([db.rpc("due_reminders"), db.rpc("due_notifications")]);
  if (r.error || n.error) return json({ error: (r.error ?? n.error)!.message }, 500);
  const due = [...(r.data ?? []), ...(n.data ?? [])];
  if (!due.length) return json({ sent: 0 });

  const users = [...new Set(due.map((d: any) => d.user_id))];
  const { data: subs } = await db.from("push_subscriptions").select("id, user_id, endpoint, p256dh, auth").in("user_id", users);
  let sent = 0; const gone: string[] = []; const failed: string[] = [];
  await Promise.all(due.flatMap((d: any) => (subs ?? []).filter((s) => s.user_id === d.user_id).map(async (s) => {
    try {
      const status = await send(s, { title: d.title, body: d.body, url: BASE + d.url, tag: d.kind.startsWith("class_") ? `${d.kind}:${d.title}` : d.kind }, vapid);
      if (status === 404 || status === 410) gone.push(s.id);
      else if (status >= 200 && status < 300) sent++;
      else failed.push(`${new URL(s.endpoint).host} ${status}`);
    } catch (e) { failed.push(String((e as Error)?.message ?? e)); }
  })));
  if (gone.length) await db.from("push_subscriptions").delete().in("id", gone);
  if (failed.length) console.error("push failures", failed);
  return json({ due: due.length, sent, removed: gone.length, failed: failed.length });
});
