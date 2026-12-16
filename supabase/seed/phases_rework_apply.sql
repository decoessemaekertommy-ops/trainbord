begin;
-- Rebuilds the strength-related catalogue programs in phases of four weeks and makes them 4, 8 or 12 weeks long.
-- Same rules as supabase/seed/phases_rework.py; backup in supabase/seed/backup_phases_2026-12-16.json. Updates and inserts only.
create temp table cfg (plan_id uuid, old int, n int, seq int[], changed boolean) on commit drop;
insert into cfg values ('c850fd22-4247-4268-80dc-da59a7a29aba'::uuid,6,8,'{1,2}',true), ('d4398863-c4a4-42be-8ee8-ace33a234437'::uuid,8,8,'{1,2}',true), ('147e32bc-e391-41b9-bce0-292b7efbd2be'::uuid,8,8,'{2,2}',false), ('7acb1d3f-ec43-4849-9231-edf828af7eb0'::uuid,8,8,'{1,2}',false), ('466d9d7b-e230-498d-a5ae-d4fa04fee0e6'::uuid,6,8,'{1,2}',false), ('838063a8-1437-4a42-aae3-a3a4daa9a365'::uuid,8,8,'{2,2}',true), ('166f976d-226a-40fc-876a-f3ff66e556b7'::uuid,10,12,'{2,3,3}',true), ('2701c582-dd16-4b68-bb49-bef48648c88e'::uuid,8,8,'{1,2}',true), ('448bb6d1-924f-4a73-b0d5-707784301c15'::uuid,12,12,'{1,2,4}',true), ('070da1e7-a79d-4737-aa9c-2d189510970c'::uuid,12,12,'{2,3,4}',true), ('947c905b-4d84-454f-b300-6a156e7e896d'::uuid,10,12,'{1,2,2}',true), ('ee895d50-df66-42f1-830f-98cc73347164'::uuid,12,12,'{1,2,2}',true), ('61b2fe52-d855-4528-9f07-ff972b6c882c'::uuid,6,8,'{1,2}',true), ('e033caec-3490-4149-a060-8149b36388dc'::uuid,8,8,'{2,5}',true), ('3a3e9d02-d71d-48f6-a1f4-e3626fd94ad3'::uuid,8,8,'{1,2}',true), ('4fc8fba5-b7cb-4ed1-b300-73b8ce0138ae'::uuid,8,8,'{4,5}',true), ('fa4d0b15-e307-44b2-8dae-ec992b0b1650'::uuid,8,8,'{2,4}',true), ('4df7c283-fcda-4fe6-9a89-56123c55334b'::uuid,8,8,'{2,4}',true), ('709f7d1a-0446-4563-972b-1e8c7f42cb58'::uuid,8,8,'{2,5}',true), ('2cf38c16-0fde-44ef-8bb6-1a4a621191df'::uuid,8,8,'{4,5}',true), ('b3cd0282-1466-4099-a714-db5602c5b658'::uuid,12,12,'{5,5,5}',true), ('73572d59-2731-4f6a-9fc9-31d2b3d20bb4'::uuid,12,12,'{5,5,5}',true), ('05b7c192-4841-4181-8175-3668f53d23a4'::uuid,12,12,'{5,5,5}',true), ('05341250-fc1f-43a7-bf09-5699165628f2'::uuid,8,8,'{2,5}',false), ('ba1b2caf-5723-4ab4-a644-94c221f4e90e'::uuid,8,8,'{4,5}',true), ('b44251aa-a9b9-4e98-8a0c-c8bb5d78234c'::uuid,8,8,'{4,5}',true), ('ba6b52cd-3ecc-435a-9676-9cb9973bd9ff'::uuid,8,8,'{2,5}',true), ('4b018d50-015f-4eb2-8a06-e69ee86fa530'::uuid,8,8,'{4,5}',true), ('c33916eb-0d67-4eb6-97ff-6a08334bbc9c'::uuid,8,8,'{2,5}',false), ('1e86f4b6-397c-4f21-9edc-35aaa90fb277'::uuid,8,8,'{4,5}',true), ('04653fb7-a0ea-4279-832f-31a5bd2c77da'::uuid,8,8,'{1,2}',true), ('3976ab85-484d-404e-96b1-0198d61288fe'::uuid,8,8,'{1,2}',true), ('de6c1317-e4e8-4426-9138-4645c063c1ba'::uuid,8,8,'{1,2}',true), ('411c414f-30e0-4d55-9dbc-f7af9e04460a'::uuid,10,12,'{2,3,4}',true), ('6f485b4c-19c1-4913-9c14-17715e137907'::uuid,8,8,'{4,5}',true), ('7de85b09-620d-48b3-bc93-cb0ff58bf316'::uuid,10,12,'{2,3,3}',true), ('4fc73386-cf9a-499e-a803-8fc0fe557e9a'::uuid,10,12,'{1,2,3}',true), ('b51d1f9c-2173-49f2-96f6-8a4d3eaf1602'::uuid,10,12,'{2,3,3}',true), ('7279f4da-daf7-4f80-aa14-852ef351cd09'::uuid,10,12,'{1,2,2}',true), ('8ed20aaf-6e73-45a2-b6e2-94001191c906'::uuid,8,8,'{1,2}',false), ('b9e45fa2-be11-4e0d-b40a-5a5f38cbe26c'::uuid,8,8,'{1,2}',true), ('d8b26c3a-758e-4bea-a95a-17ed74e0cbfc'::uuid,10,12,'{1,2,4}',true), ('db2e69bc-b8e7-4ce2-a62e-b70558226449'::uuid,10,12,'{1,2,3}',true), ('81b7bc24-043e-426b-92e0-e6964b61baef'::uuid,10,12,'{2,3,3}',true), ('14d1cf31-1a6a-43d5-9eca-917c52fcef2d'::uuid,10,12,'{2,3,4}',true), ('45d3e69d-793f-45a8-be7c-9810d71c3315'::uuid,10,12,'{2,3,4}',true), ('eb1f1053-dac1-49bc-95cb-1e749b6997b3'::uuid,10,12,'{1,2,3}',true), ('3172a8c5-a3e1-4d00-adde-493db8c9f980'::uuid,10,12,'{2,3,3}',true), ('c8700226-11d4-4cc5-ba79-bb05573caca3'::uuid,8,8,'{2,2}',true), ('bc6ca953-cb98-4079-a3ce-b40748765f81'::uuid,8,8,'{2,4}',true), ('160ae2b2-5559-42d0-a35e-4abb3b165034'::uuid,6,8,'{1,2}',true), ('fe620e5e-bd67-444d-8238-5eb3c889462f'::uuid,6,8,'{1,2}',true);

create or replace function pg_temp.kind(nm text) returns text language sql immutable as $$
  select case when nm ~* '^(test|opwarming|dynamische opwarming|inlopen|uitlopen|cooldown|cool-down|stretchen)|cat-camel|hip hinge met stok|turkish get-up' then null when nm ~* 'jump|sprong|bound|pogo|slam|worp|clean|swing|speed (squat|bench)|high pull|skater|depth|hordensprong' then 'explosive'
              when nm ~* 'pallof|dead bug|knee raise|bird dog|ab wheel|superman|mcgill|crunch|back extension|side plank|plank shoulder|russian' then 'core' when nm ~* 'face pull|lateral raise|triceps|leg curl|calf|hammer|curl|rear delt|fly|leg extension|kickback|abductor|donkey|fire hydrant|clamshell|shrug|straight-arm|tibialis|glute bridge' then 'small' else 'big' end $$;
create or replace function pg_temp.clean(n text) returns text language sql immutable as $$
  select regexp_replace(regexp_replace(regexp_replace(regexp_replace(coalesce(n, ''),
    '\y\d+(\s*[-–à]\s*\d+)?\s+per\s+(kant|been|arm|richting)', 'per \2', 'g'),
    '(^|\.\s+)per (kant|been|arm|richting)', '\1Per \2', 'g'),
    '\s*Laat \d( à \d)? herhaling(en)? in reserve[^.]*\.', '', 'g'), '^\s+|\s+$', '', 'g') $$;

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
    update public.plans set duration_weeks = c.n where id = c.plan_id;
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
    s := ((case ph when 1 then '{2,2,3,2}' when 2 then '{3,3,4,2}' when 3 then '{3,4,4,3}' when 4 then '{4,5,5,3}' else '{3,4,4,3}' end)::int[])[case when bw = 3 and lst then 3 else bw + 1 end];
    if k = 'core' then s := least(s, 3); end if;
    if ph = 5 and k = 'big' then s := least(s, 4); end if;
    lo := case k when 'big' then (array[12,8,8,3,3])[ph] when 'small' then (array[12,10,10,8,8])[ph] when 'core' then (array[12,8,8,8,8])[ph] else (array[5,8,8,5,8])[ph] end;
    hi := case k when 'big' then (array[15,12,10,5,5])[ph] when 'small' then (array[15,12,12,10,10])[ph] when 'core' then (array[20,12,12,12,12])[ph] else (array[8,10,10,8,10])[ph] end;
    rst := case k when 'big' then (array[60,60,60,180,90])[ph] when 'small' then (array[60,60,60,90,60])[ph] when 'core' then 45 else (array[60,60,60,90,90])[ph] end;
    tmp := case k when 'big' then (array['4/2/1','2/0/2','2/0/2','X/X/X','X/X/X'])[ph] when 'small' then (array['4/2/1','2/0/2','2/0/2','2/0/2','2/0/2'])[ph]
                  when 'core' then (array['4/2/1','2/0/2','2/0/2','2/0/2','X/X/X'])[ph] else (array[null,null,null,'X/X/X','X/X/X'])[ph] end;
    if ph >= 4 and k = 'big' and (r.nm !~* 'back squat|front squat|deadlift|bench press|overhead press|push press|barbell row|hip thrust|trap bar|sumo|pause squat|pull-ups met gewicht' or r.nm ~* 'roemeense|romanian|op één been|dumbbell|jump') then lo := 6; hi := 8; s := least(s, 3); rst := 90; tmp := '2/0/2'; end if;
    if ph >= 4 and k = 'small' then s := least(s, 3); end if;
    if r.nm ~* 'pull-?ups|chin-?ups|\ydips\y|pistol|archer|nordic|pike push-up|muur-push-ups' then lo := r.reps_min; hi := coalesce(r.reps_max, r.reps_min); end if;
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
commit;
