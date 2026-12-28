// Trainbord: food lookup. Searches Open Food Facts (brands, barcodes) and USDA FoodData Central (generic foods),
// turns the results into rows of public.foods and stores them in the shared cache.
// - Signed-in users only, at most 60 searches in 10 minutes per person. The USDA key stays here as a secret (USDA_API_KEY); without it, USDA is skipped.
// - Values are never invented: anything a source does not give, or gives out of range, stays null.
// - Open Food Facts data is © Open Food Facts contributors, ODbL; the app shows that attribution.
import { createClient } from "npm:@supabase/supabase-js@2";

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const USDA_KEY = Deno.env.get("USDA_API_KEY") ?? "";
const UA = "Trainbord/1.0 (https://trainbord.github.io/)";
const ORIGINS = ["https://trainbord.github.io", "https://decoessemaekertommy-ops.github.io", "http://localhost:3000"];

type Food = {
  source: "off" | "usda"; source_id: string; barcode: string | null; name: string; brand: string | null; basis: "g" | "ml";
  kcal: number | null; protein_g: number | null; carbs_g: number | null; fat_g: number | null; sat_fat_g: number | null;
  sugars_g: number | null; fiber_g: number | null; salt_g: number | null; serving_label: string | null; serving_size: number | null;
};
type Micro = { nutrient: string; amount: number; unit: "g" | "mg" | "µg" };

/** a number in [lo, hi], else null (missing or unreliable) */
const num = (v: unknown, hi = 100, lo = 0): number | null => {
  const n = typeof v === "string" ? Number(v.replace(",", ".")) : typeof v === "number" ? v : NaN;
  return Number.isFinite(n) && n >= lo && n <= hi ? Math.round(n * 1000) / 1000 : null;
};
const text = (v: unknown, max: number) => (typeof v === "string" && v.trim() ? v.trim().slice(0, max) : null);

// ---------- Open Food Facts ----------
const OFF_FIELDS = "code,product_name,product_name_nl,product_name_en,brands,quantity,serving_size,serving_quantity,nutriments";
const OFF_MICRO: [string, string, "mg" | "µg", number][] = [   // OFF stores these in grams per 100
  ["vitamin-c", "vitamin_c", "mg", 1e3], ["calcium", "calcium", "mg", 1e3], ["iron", "iron", "mg", 1e3], ["magnesium", "magnesium", "mg", 1e3],
  ["potassium", "potassium", "mg", 1e3], ["zinc", "zinc", "mg", 1e3], ["vitamin-d", "vitamin_d", "µg", 1e6], ["vitamin-a", "vitamin_a", "µg", 1e6],
  ["vitamin-b12", "vitamin_b12", "µg", 1e6],
];

function fromOff(p: any): { food: Food; micro: Micro[] } | null {
  const code = String(p?.code ?? "");
  const name = text(p?.product_name_nl, 200) ?? text(p?.product_name_en, 200) ?? text(p?.product_name, 200);
  if (!/^[0-9]{6,14}$/.test(code) || !name) return null;
  const n = p.nutriments ?? {};
  const kj = num(n["energy-kj_100g"] ?? n["energy_100g"], 4200);
  const sodium = num(n["sodium_100g"]);
  const liquid = /\b\d+(?:[.,]\d+)?\s*(ml|cl|l)\b/i.test(String(p.quantity ?? ""));
  const food: Food = {
    source: "off", source_id: code, barcode: code, name, brand: text(String(p.brands ?? "").split(",")[0], 200), basis: liquid ? "ml" : "g",
    kcal: num(n["energy-kcal_100g"], 1000) ?? (kj != null ? Math.round((kj / 4.184) * 100) / 100 : null),
    protein_g: num(n["proteins_100g"]), carbs_g: num(n["carbohydrates_100g"]), fat_g: num(n["fat_100g"]),
    sat_fat_g: num(n["saturated-fat_100g"]), sugars_g: num(n["sugars_100g"]), fiber_g: num(n["fiber_100g"]),
    salt_g: num(n["salt_100g"]) ?? (sodium != null ? Math.round(sodium * 2.5 * 1000) / 1000 : null),
    serving_label: text(p.serving_size, 80), serving_size: num(p.serving_quantity, 5000, 0.01),
  };
  const micro = OFF_MICRO.flatMap(([k, nutrient, unit, f]) => {
    const v = num(n[`${k}_100g`]);
    return v == null ? [] : [{ nutrient, unit, amount: Math.round(v * f * 1000) / 1000 }];
  });
  return { food, micro };
}

async function offSearch(q: string) {
  const u = `https://world.openfoodfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(q)}&search_simple=1&action=process&json=1&page_size=20&fields=${OFF_FIELDS}`;
  const r = await fetch(u, { headers: { "User-Agent": UA }, signal: AbortSignal.timeout(9000) });
  if (!r.ok) throw new Error(`Open Food Facts ${r.status}`);
  return ((await r.json()).products ?? []).map(fromOff).filter(Boolean) as { food: Food; micro: Micro[] }[];
}

async function offBarcode(code: string) {
  const r = await fetch(`https://world.openfoodfacts.org/api/v2/product/${code}?fields=${OFF_FIELDS}`, { headers: { "User-Agent": UA }, signal: AbortSignal.timeout(9000) });
  if (r.status === 404) return [];
  if (!r.ok) throw new Error(`Open Food Facts ${r.status}`);
  const j = await r.json();
  const f = j.status === 1 ? fromOff({ ...j.product, code }) : null;
  return f ? [f] : [];
}

// ---------- USDA FoodData Central (Foundation + SR Legacy: values per 100 g) ----------
const USDA_MICRO: Record<number, [string, "mg" | "µg"]> = {
  1162: ["vitamin_c", "mg"], 1087: ["calcium", "mg"], 1089: ["iron", "mg"], 1090: ["magnesium", "mg"], 1092: ["potassium", "mg"],
  1095: ["zinc", "mg"], 1114: ["vitamin_d", "µg"], 1106: ["vitamin_a", "µg"], 1178: ["vitamin_b12", "µg"],
};
function fromUsda(f: any): { food: Food; micro: Micro[] } | null {
  const name = text(f?.description, 200);
  if (!name || !f?.fdcId) return null;
  const by = new Map<number, number>();
  for (const x of f.foodNutrients ?? []) if (typeof x.value === "number") by.set(Number(x.nutrientId), x.value);
  const sodium = num(by.get(1093), 100000);   // mg
  const food: Food = {
    source: "usda", source_id: String(f.fdcId), barcode: null, name, brand: null, basis: "g",
    kcal: num(by.get(1008) ?? by.get(2047) ?? by.get(2048), 1000),
    protein_g: num(by.get(1003)), carbs_g: num(by.get(1005)), fat_g: num(by.get(1004)), sat_fat_g: num(by.get(1258)),
    sugars_g: num(by.get(2000) ?? by.get(1063)), fiber_g: num(by.get(1079)),
    salt_g: sodium != null ? Math.round((sodium * 2.5) / 1000 * 1000) / 1000 : null,
    serving_label: null, serving_size: null,
  };
  const micro = Object.entries(USDA_MICRO).flatMap(([id, [nutrient, unit]]) => {
    const v = num(by.get(Number(id)), 1e6);
    return v == null ? [] : [{ nutrient, unit, amount: v }];
  });
  return { food, micro };
}

async function usdaSearch(q: string) {
  if (!USDA_KEY) return [];
  const u = `https://api.nal.usda.gov/fdc/v1/foods/search?query=${encodeURIComponent(q)}&pageSize=15&dataType=Foundation,SR%20Legacy`;
  const r = await fetch(u, { headers: { "X-Api-Key": USDA_KEY }, signal: AbortSignal.timeout(9000) });   // the key in a header: never part of an address or an error text
  if (!r.ok) throw new Error(`USDA ${r.status}`);
  return ((await r.json()).foods ?? []).map(fromUsda).filter(Boolean) as { food: Food; micro: Micro[] }[];
}

// ---------- cache ----------
async function store(found: { food: Food; micro: Micro[] }[]) {
  // one row per product: a search can return the same product twice, and an upsert may touch a row only once
  const list = [...new Map(found.map((x) => [`${x.food.source}:${x.food.source_id}`, x])).values()];
  if (!list.length) return [];
  const now = new Date().toISOString();
  const { data, error } = await db.from("foods").upsert(list.map((x) => ({ ...x.food, fetched_at: now })), { onConflict: "source,source_id" })
    .select("id, source, source_id, barcode, name, brand, basis, kcal, protein_g, carbs_g, fat_g, sat_fat_g, sugars_g, fiber_g, salt_g, serving_label, serving_size");
  if (error) throw error;
  const id = new Map(data.map((r: any) => [`${r.source}:${r.source_id}`, r.id]));
  const micro = list.flatMap((x) => x.micro.map((m) => ({ ...m, food_id: id.get(`${x.food.source}:${x.food.source_id}`) })));
  const portions = list.flatMap((x) => x.food.serving_size && x.food.serving_label
    ? [{ food_id: id.get(`${x.food.source}:${x.food.source_id}`), label: x.food.serving_label, amount: x.food.serving_size }] : []);
  if (micro.length) await db.from("food_nutrients").upsert(micro, { onConflict: "food_id,nutrient" });
  if (portions.length) await db.from("food_portions").upsert(portions, { onConflict: "food_id,label" });
  return data;
}

Deno.serve(async (req) => {
  const origin = req.headers.get("origin") ?? "";
  const cors = {
    "Access-Control-Allow-Origin": ORIGINS.includes(origin) ? origin : ORIGINS[0],
    "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
    "Access-Control-Allow-Methods": "GET, OPTIONS",
    "Vary": "Origin",
  };
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

  // a valid token is not enough: it has to belong to a person who is signed in
  const { data: who } = await db.auth.getUser((req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, ""));
  if (!who?.user) return json({ error: "Sign in again." }, 401);
  const { data: ok, error: rateErr } = await db.rpc("rate_ok", { p_user: who.user.id, p_what: "food", p_max: 60, p_minutes: 10 });
  if (rateErr) { console.error("rate_ok", rateErr.message); return json({ error: "The food database could not be reached. Try again in a moment." }, 503); }
  if (!ok) return json({ error: "Too many searches in a short time. Try again in a few minutes." }, 429);

  const url = new URL(req.url);
  const q = (url.searchParams.get("q") ?? "").trim().slice(0, 80);
  const barcode = (url.searchParams.get("barcode") ?? "").replace(/\D/g, "");
  try {
    if (barcode) {
      if (barcode.length < 6 || barcode.length > 14) return json({ error: "That barcode is not valid." }, 400);
      return json({ foods: await store(await offBarcode(barcode)) });
    }
    if (q.length < 2) return json({ error: "Type at least 2 letters." }, 400);
    const [off, usda] = await Promise.allSettled([offSearch(q), usdaSearch(q)]);
    const found = [...(usda.status === "fulfilled" ? usda.value : []), ...(off.status === "fulfilled" ? off.value : [])];
    // which source did not answer; the reason stays in the log
    const warnings = ([["Open Food Facts", off], ["USDA", usda]] as const).filter(([, r]) => r.status === "rejected")
      .map(([name, r]) => { console.error(name, String((r as PromiseRejectedResult).reason?.message ?? "")); return `${name} did not answer`; });
    return json({ foods: await store(found), warnings });
  } catch (e) {
    console.error("food-lookup", String((e as Error)?.message ?? e));   // details stay in the log, not in the answer
    return json({ error: "The food database could not be reached. Try again in a moment." }, 502);
  }
});
