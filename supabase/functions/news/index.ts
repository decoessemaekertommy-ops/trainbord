// Trainbord: news. Called every three hours by pg_cron (job trainbord-news) with the shared cron secret.
// Reads the RSS/Atom feeds in news_sources and stores the newest items: title, a short intro, picture, link.
// The article itself stays on the source's site; we only link to it.
import { createClient } from "npm:@supabase/supabase-js@2";
import { XMLParser } from "npm:fast-xml-parser@4";

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const UA = "Mozilla/5.0 (compatible; TrainbordNews/1.0; +https://decoessemaekertommy-ops.github.io/trainbord/v2/news/)";
const MAX_AGE_DAYS = 90, PER_FEED = 25, KEEP_DAYS = 90;   // slow blogs still show their latest posts
const parser = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: "@", htmlEntities: true, processEntities: true, trimValues: true });

type Source = { id: string; feed_url: string; category: string; lang: string; exclude: string | null };
type Item = { source_id: string; url: string; title: string; summary: string; image_url: string | null; published_at: string; category: string; lang: string };

const arr = <T,>(x: T | T[] | undefined): T[] => (x == null ? [] : Array.isArray(x) ? x : [x]);
const text = (x: unknown): string => typeof x === "string" ? x : typeof x === "number" ? String(x)
  : x && typeof x === "object" ? text((x as Record<string, unknown>)["#text"] ?? (x as Record<string, unknown>)["__cdata"] ?? "") : "";
const ENT: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", hellip: "…", rsquo: "’", lsquo: "‘", ldquo: "“", rdquo: "”", ndash: "–", mdash: "—" };
const decode = (s: string) => s.replace(/&(#x?[0-9a-f]+|\w+);/gi, (m, e: string) =>
  e[0] === "#" ? String.fromCodePoint(e[1].toLowerCase() === "x" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10)) : ENT[e.toLowerCase()] ?? m);
const plain = (html: string) => decode(html.replace(/<(script|style)[\s\S]*?<\/\1>/gi, " ").replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();
function cut(s: string, n: number) {
  if (s.length <= n) return s;
  const t = s.slice(0, n); const sp = t.lastIndexOf(" ");
  return (sp > n * 0.6 ? t.slice(0, sp) : t).replace(/[\s,.;:–-]+$/, "") + "…";
}
const https = (u: string | undefined | null) => { try { const x = new URL(u ?? ""); return x.protocol === "https:" ? x.href : null; } catch { return null; } };

function image(it: Record<string, any>, html: string): string | null {
  const cands: (string | undefined)[] = [];
  for (const m of [...arr(it["media:content"]), ...arr(it["media:group"]?.["media:content"])]) if (!m?.["@medium"] || m["@medium"] === "image") cands.push(m?.["@url"]);
  for (const m of arr(it["media:thumbnail"])) cands.push(m?.["@url"]);
  for (const l of arr(it.link)) if (l?.["@rel"] === "enclosure" && String(l["@type"] ?? "").startsWith("image")) cands.push(l["@href"]);   // Atom (Sporza)
  for (const e of arr(it.enclosure)) if (String(e?.["@type"] ?? "image").startsWith("image")) cands.push(e?.["@url"]);
  cands.push(it.image?.url ?? it.image?.["@href"]);
  const m = html.match(/<img[^>]+src=["']([^"']+)["']/i); if (m) cands.push(decode(m[1]));
  for (const c of cands) { const u = https(c); if (u) return u; }
  return null;
}

function link(it: Record<string, any>): string | null {
  for (const l of arr(it.link)) {
    if (typeof l === "string") { const u = https(l) ?? (l.startsWith("http://") ? l : null); if (u) return u; }
    else if (l?.["@href"] && (!l["@rel"] || l["@rel"] === "alternate")) return l["@href"];
  }
  const g = text(it.guid); return /^https?:\/\//.test(g) ? g : null;
}

function items(src: Source, xml: string): Item[] {
  const doc = parser.parse(xml);
  const list: Record<string, any>[] = doc?.rss ? arr(doc.rss.channel?.item) : doc?.feed ? arr(doc.feed.entry) : doc?.["rdf:RDF"] ? arr(doc["rdf:RDF"].item) : [];
  const since = Date.now() - MAX_AGE_DAYS * 864e5, future = Date.now() + 864e5;
  const out: Item[] = [];
  for (const it of list) {
    const url = link(it); const title = cut(plain(text(it.title)), 300);
    if (!url || !title) continue;
    if (src.exclude && new RegExp(src.exclude, "i").test(url)) continue;   // e.g. a gossip section
    const when = new Date(text(it.pubDate) || text(it["dc:date"]) || text(it.published) || text(it.updated));
    if (isNaN(+when) || +when < since || +when > future) continue;
    const html = text(it["content:encoded"]) || text(it.description) || text(it.summary) || text(it.content);
    let summary = cut(plain(html).replace(/The post .* appeared first on .*$/i, "").replace(/Continue reading.*$/i, "").trim(), 280);
    if (summary.toLowerCase() === title.toLowerCase()) summary = "";
    out.push({ source_id: src.id, url, title, summary, image_url: image(it, html), published_at: when.toISOString(), category: src.category, lang: src.lang });
  }
  return out.sort((a, b) => b.published_at.localeCompare(a.published_at)).slice(0, PER_FEED);
}

Deno.serve(async (req) => {
  const { data: cfg } = await db.rpc("push_config");
  if (!cfg?.reminders_cron || req.headers.get("x-cron-secret") !== cfg.reminders_cron) return new Response("Not allowed.", { status: 401 });

  const { data: sources } = await db.from("news_sources").select("id, feed_url, category, lang, exclude").eq("active", true);
  const report: Record<string, number | string> = {};
  await Promise.all((sources ?? []).map(async (src: Source) => {
    try {
      const res = await fetch(src.feed_url, { headers: { "User-Agent": UA, Accept: "application/rss+xml, application/atom+xml, application/xml, text/xml" }, signal: AbortSignal.timeout(20000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const found = items(src, await res.text());
      if (found.length) {
        const { error } = await db.from("news_items").upsert(found, { onConflict: "url", ignoreDuplicates: true });
        if (error) throw new Error(error.message);
      }
      report[src.id] = found.length;
      await db.from("news_sources").update({ last_ok_at: new Date().toISOString(), last_error: null }).eq("id", src.id);
    } catch (e) {
      report[src.id] = String((e as Error)?.message ?? e).slice(0, 200);
      await db.from("news_sources").update({ last_error: String(report[src.id]) }).eq("id", src.id);
    }
  }));
  await db.from("news_items").delete().lt("published_at", new Date(Date.now() - KEEP_DAYS * 864e5).toISOString());
  return new Response(JSON.stringify(report), { headers: { "Content-Type": "application/json" } });
});
