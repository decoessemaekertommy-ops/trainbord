"""Turns the rules of phases_rework.py into one compact SQL script that runs on the server (the full SQL is too big
to send), plus the expected totals per program to check the result against. Usage: python3 phases_rework_server.py"""
import json, runpy
g = runpy.run_path('supabase/seed/phases_rework.py')
P, length, sequence, item_target, describe = g['P'], g['length'], g['sequence'], g['item_target'], g['describe']
q = g['q']
upd = dict(g['upd_items'])
cfg, expect = [], {}
for p in P:
    ws = p['workouts']; old = max(w['week'] for w in ws); n = length(old); seq = sequence(p, n)
    changed = any(it['id'] in upd for w in ws for it in (w['items'] or []))
    desc = [d for pid, nn, d in g['upd_plans'] if pid == p['id']][0]
    cfg.append(f"({q(p['id'])}::uuid, {old}, {n}, '{{{','.join(map(str, seq))}}}'::int[], {'true' if changed else 'false'}, {q(desc)})")
    # the program as it should be afterwards
    rows, phases = [], []
    for w in ws:
        for it in w['items'] or []:
            r = dict(it); r.update(upd.get(it['id'], {})); rows.append(r)
        phases.append(seq[(w['week'] - 1) // 4] if changed else 0)
    nw = [w for w in g['new_workouts'] if w['plan_id'] == p['id']]
    ids = {w['id'] for w in nw}
    rows += [r for r in g['new_items'] if r['plan_workout_id'] in ids]
    phases += [w['phase'] or 0 for w in nw]
    expect[p['id']] = dict(title=p['title'], workouts=len(ws) + len(nw), items=len(rows), sets=sum(r['sets'] or 0 for r in rows),
        reps=sum((r['reps_min'] or 0) + (r['reps_max'] or 0) for r in rows), rest=sum(r['rest_s'] or 0 for r in rows),
        rpe=round(sum(float(r['rpe'] or 0) for r in rows), 1), tempo=sum(1 for r in rows if r.get('tempo')), phase=sum(phases),
        notes=sum(len(r['notes'] or '') for r in rows), weeks=n)
json.dump(expect, open('/tmp/phases_expect.json', 'w'), ensure_ascii=False)

MAIN = g['MAIN'].pattern; NOT_MAIN = g['NOT_MAIN'].pattern
pg = lambda r: r.pattern.replace('\\b', '\\y')
sql = f"""-- Rebuilds the strength-related catalogue programs in phases of four weeks and makes them 4, 8 or 12 weeks long.
-- Same rules as supabase/seed/phases_rework.py; backup in supabase/seed/backup_phases_2026-12-16.json. Updates and inserts only.
create temp table cfg (plan_id uuid, old int, n int, seq int[], changed boolean, description text) on commit drop;
insert into cfg values {', '.join(cfg)};

create or replace function pg_temp.kind(nm text) returns text language sql immutable as $$
  select case when nm ~* {q(pg(g['SKIP']))} then null when nm ~* {q(pg(g['EXPLOSIVE']))} then 'explosive'
              when nm ~* {q(pg(g['CORE']))} then 'core' when nm ~* {q(pg(g['SMALL']))} then 'small' else 'big' end $$;
create or replace function pg_temp.clean(n text) returns text language sql immutable as $$
  select regexp_replace(regexp_replace(regexp_replace(regexp_replace(coalesce(n, ''),
    '\\y\\d+(\\s*[-–à]\\s*\\d+)?\\s+per\\s+(kant|been|arm|richting)', 'per \\2', 'g'),
    '(^|\\.\\s+)per (kant|been|arm|richting)', '\\1Per \\2', 'g'),
    '\\s*Laat \\d( à \\d)? herhaling(en)? in reserve[^.]*\\.', '', 'g'), '^\\s+|\\s+$', '', 'g') $$;

do $$
declare c record; w record; r record; wk int; src int; nid uuid;
  ph int; bw int; lst boolean; deload boolean; k text; s int; lo int; hi int; rst int; tmp text; rp numeric; pct numeric;
begin
  -- 1. the extra weeks: a copy of the week four weeks earlier
  for c in select * from cfg loop
    for wk in c.old + 1 .. c.n loop
      src := wk - 4; while src > c.old loop src := src - 4; end loop;
      for w in select * from public.plan_workouts x where x.plan_id = c.plan_id and x.week = src order by x.day, x.position loop
        insert into public.plan_workouts (owner_id, company_id, plan_id, week, day, position, title, kind, notes, est_minutes)
        values (w.owner_id, w.company_id, c.plan_id, wk, w.day, w.position, w.title, w.kind, w.notes, w.est_minutes) returning id into nid;
        insert into public.plan_items (plan_workout_id, position, exercise_id, exercise_name, group_label, sets, reps_min, reps_max, load_kg, load_pct_1rm, rpe, rest_s, duration_s, distance_m, pace_s_per_km, notes)
        select nid, i.position, i.exercise_id, i.exercise_name, i.group_label, i.sets, i.reps_min, i.reps_max, i.load_kg, i.load_pct_1rm, i.rpe, i.rest_s, i.duration_s, i.distance_m, i.pace_s_per_km, i.notes
          from public.plan_items i where i.plan_workout_id = w.id;
      end loop;
    end loop;
    update public.plans set duration_weeks = c.n, description = c.description where id = c.plan_id;
  end loop;
  -- 2. the phase of every week
  update public.plan_workouts x set phase = cf.seq[(x.week - 1) / 4 + 1] from cfg cf where cf.changed and x.plan_id = cf.plan_id and x.week is not null;
  -- 3. the targets of the strength exercises
  for r in select i.id, i.exercise_name nm, i.reps_min, i.reps_max, i.notes, i.load_pct_1rm, x.week, cf.seq
             from public.plan_items i join public.plan_workouts x on x.id = i.plan_workout_id join cfg cf on cf.plan_id = x.plan_id
            where cf.changed and x.kind = 'strength' and i.reps_min is not null and i.distance_m is null and x.week is not null loop
    k := pg_temp.kind(r.nm);
    continue when k is null;
    ph := r.seq[(r.week - 1) / 4 + 1]; bw := (r.week - 1) % 4; lst := (r.week - 1) / 4 = array_length(r.seq, 1) - 1; deload := bw = 3 and not lst;
    s := ((case ph when 1 then '{{2,2,3,2}}' when 2 then '{{3,3,4,2}}' when 3 then '{{3,4,4,3}}' when 4 then '{{4,5,5,3}}' else '{{3,4,4,3}}' end)::int[])[case when bw = 3 and lst then 3 else bw + 1 end];
    if k = 'core' then s := least(s, 3); end if;
    if ph = 5 and k = 'big' then s := least(s, 4); end if;
    lo := case k when 'big' then (array[12,8,8,3,3])[ph] when 'small' then (array[12,10,10,8,8])[ph] when 'core' then (array[12,8,8,8,8])[ph] else (array[5,8,8,5,8])[ph] end;
    hi := case k when 'big' then (array[15,12,10,5,5])[ph] when 'small' then (array[15,12,12,10,10])[ph] when 'core' then (array[20,12,12,12,12])[ph] else (array[8,10,10,8,10])[ph] end;
    rst := case k when 'big' then (array[60,60,60,180,90])[ph] when 'small' then (array[60,60,60,90,60])[ph] when 'core' then 45 else (array[60,60,60,90,90])[ph] end;
    tmp := case k when 'big' then (array['4/2/1','2/0/2','2/0/2','X/X/X','X/X/X'])[ph] when 'small' then (array['4/2/1','2/0/2','2/0/2','2/0/2','2/0/2'])[ph]
                  when 'core' then (array['4/2/1','2/0/2','2/0/2','2/0/2','X/X/X'])[ph] else (array[null,null,null,'X/X/X','X/X/X'])[ph] end;
    if ph >= 4 and k = 'big' and (r.nm !~* {q(MAIN)} or r.nm ~* {q(NOT_MAIN)}) then lo := 6; hi := 8; s := least(s, 3); rst := 90; tmp := '2/0/2'; end if;
    if ph >= 4 and k = 'small' then s := least(s, 3); end if;
    if r.nm ~* {q(pg(g['OWN_REPS']))} then lo := r.reps_min; hi := coalesce(r.reps_max, r.reps_min); end if;
    rp := case when not (bw = 3 and lst) then (array[6,7,7.5,8,8])[ph] + (array[0,0.5,1,-1.5])[bw + 1] else (array[6,7,7.5,8,8])[ph] + 1 end;
    if k in ('core', 'explosive') then rp := null; end if;
    if k = 'small' and rp is not null then rp := least(rp, 8); end if;
    if rp is not null then rp := least(9, rp); end if;
    if deload and rp is not null then rp := greatest(5, rp); end if;
    pct := r.load_pct_1rm;
    if pct is not null then pct := case when k <> 'explosive' then (array[60,72,78,87,85])[ph] - case when deload then 10 else 0 end else 35 end; end if;
    update public.plan_items set sets = s, reps_min = lo, reps_max = hi, rest_s = rst, tempo = tmp, rpe = rp, load_pct_1rm = pct, notes = pg_temp.clean(r.notes) where id = r.id;
  end loop;
end $$;
"""
open('supabase/seed/phases_rework_server.sql', 'w').write(sql)
print(len(sql))
