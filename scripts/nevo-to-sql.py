#!/usr/bin/env python3
"""Turn the NEVO-online 2025/9.0 CSV (RIVM) into idempotent SQL for public.foods.

Usage: python3 scripts/nevo-to-sql.py NEVO2025_v9.0.csv OUT_DIR [rows_per_file]

Values are copied unchanged (per 100 g or 100 ml); empty cells stay NULL. The one derived
value is salt_g = sodium (mg) x 2.5 / 1000, the EU label convention; sodium itself is kept
in food_nutrients. The dataset is not committed to the repo: get it from RIVM (NEVO-online).
"""
import csv
import os
import sys

# NEVO column -> foods column
MAIN = {
    'ENERCC (kcal)': 'kcal', 'PROT (g)': 'protein_g', 'CHO (g)': 'carbs_g', 'FAT (g)': 'fat_g',
    'FASAT (g)': 'sat_fat_g', 'SUGAR (g)': 'sugars_g', 'FIBT (g)': 'fiber_g',
}
# NEVO column -> (food_nutrients.nutrient, unit)
EXTRA = {
    'WATER (g)': ('water', 'g'), 'ALC (g)': ('alcohol', 'g'), 'FAMSCIS (g)': ('mono_fat', 'g'),
    'FAPU (g)': ('poly_fat', 'g'), 'FATRS (g)': ('trans_fat', 'g'), 'CHORL (mg)': ('cholesterol', 'mg'),
    'NA (mg)': ('sodium', 'mg'), 'K (mg)': ('potassium', 'mg'), 'CA (mg)': ('calcium', 'mg'),
    'MG (mg)': ('magnesium', 'mg'), 'FE (mg)': ('iron', 'mg'), 'ZN (mg)': ('zinc', 'mg'),
    'VITC (mg)': ('vitamin_c', 'mg'), 'VITD (µg)': ('vitamin_d', 'µg'), 'VITB12 (µg)': ('vitamin_b12', 'µg'),
}


def num(v):
    return v.replace(',', '.') if v else None


def lit(v):
    return 'null::numeric' if v is None else v


def text(s):
    return "'" + s.replace("'", "''") + "'"


def rows(path):
    with open(path, encoding='utf-8', newline='') as f:
        r = csv.reader(f, delimiter='|')
        head = next(r)
        for row in r:
            yield dict(zip(head, row))


def statement(batch):
    foods, nutr = [], []
    for d in batch:
        code = d['NEVO-code']
        basis = 'ml' if d['Hoeveelheid/Quantity'].strip() == 'per 100ml' else 'g'
        na = num(d['NA (mg)'])
        salt = None if na is None else f'round({na} * 2.5 / 1000, 3)'
        vals = ["'nevo'::public.food_source", text(code), text(d['Voedingsmiddelnaam/Dutch food name'][:200]), text(basis)]
        vals += [lit(num(d[c])) for c in MAIN] + [lit(salt)]
        foods.append('(' + ', '.join(vals) + ')')
        for c, (n, u) in EXTRA.items():
            v = num(d[c])
            if v is not None:
                nutr.append(f"({text(code)}, {text(n)}, {v}, {text(u)})")
    cols = 'source, source_id, name, basis, ' + ', '.join(MAIN.values()) + ', salt_g'
    upd = ', '.join(f'{c} = excluded.{c}' for c in ['name', 'basis', *MAIN.values(), 'salt_g'])
    sql = (f"insert into public.foods ({cols}, fetched_at) select v.*, now() from (values\n" + ',\n'.join(foods)
           + f") as v({cols})\non conflict (source, source_id) do update set {upd}, fetched_at = now();\n")
    if nutr:
        sql += ("insert into public.food_nutrients (food_id, nutrient, amount, unit)\n"
                "select f.id, v.n, v.a, v.u from (values\n" + ',\n'.join(nutr)
                + ") as v(code, n, a, u) join public.foods f on f.source = 'nevo' and f.source_id = v.code\n"
                "on conflict (food_id, nutrient) do update set amount = excluded.amount, unit = excluded.unit;\n")
    return sql


def main():
    src, out = sys.argv[1], sys.argv[2]
    size = int(sys.argv[3]) if len(sys.argv) > 3 else 400
    os.makedirs(out, exist_ok=True)
    data = list(rows(src))
    for i in range(0, len(data), size):
        with open(os.path.join(out, f'nevo_{i // size:02d}.sql'), 'w', encoding='utf-8') as f:
            f.write(statement(data[i:i + size]))
    print(f'{len(data)} foods -> {out}')


if __name__ == '__main__':
    main()
