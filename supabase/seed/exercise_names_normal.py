"""Library names the way trainers say them: "Squat met langhalter" becomes "Back squat", "Voorovergebogen roeien met
langhalter" becomes "Barbell row". Odd variants and doubles are hidden from the library (not deleted: sessions that use
them keep working). Logged sets, records, plans and training maxes under an old name move to the new name, and the old
name stays findable through the checked list (exercise_aliases).
Run:  python3 exercise_names_normal.py  ->  ../migrations/20261210050000_exercise_names_normal.sql  and updates generator.json
"""
import json, os, re
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))

RENAME = {
 'Squat met langhalter': 'Back squat', 'Front squat met langhalter': 'Front squat', 'Box squat met langhalter': 'Box squat',
 'Squat met dumbbells': 'Dumbbell squat', 'Bench press met langhalter': 'Bench press', 'Bench press met langhalter, smalle greep': 'Close-grip bench press',
 'Bench press met langhalter, brede greep': 'Wide-grip bench press', 'Bench press met dumbbells': 'Dumbbell bench press',
 'Incline bench press met langhalter': 'Incline bench press', 'Incline bench press met dumbbells': 'Incline dumbbell press',
 'Decline bench press met langhalter': 'Decline bench press', 'Deadlift met langhalter': 'Deadlift', 'Deadlift met dumbbells': 'Dumbbell deadlift',
 'Deadlift met langhalter en gestrekte benen': 'Stiff-leg deadlift', 'Deadlift met gestrekte benen, dumbbells': 'Dumbbell stiff-leg deadlift',
 'Voorovergebogen roeien met langhalter': 'Barbell row', 'Roeien met één dumbbell': 'One-arm dumbbell row',
 'Roeien met dumbbells op een schuine bank': 'Chest-supported row', 'Zittend roeien aan de kabel': 'Seated cable row',
 'Zittend roeien op het toestel': 'Seated row machine', 'T-bar roeien met handvat': 'T-bar row', 'T-bar roeien op het toestel': 'T-bar row machine',
 'Lat pulldown met brede greep': 'Lat pulldown', 'Lat pulldown met smalle greep vooraan': 'Close-grip lat pulldown', 'Pulldown met V-stang': 'V-bar pulldown',
 'Pulldown met gestrekte armen': 'Straight-arm pulldown', 'Chin-up': 'Chin-ups', 'Staande military press': 'Overhead press',
 'Shoulder press met langhalter': 'Barbell shoulder press', 'Zittende shoulder press met dumbbells': 'Dumbbell shoulder press',
 'Shoulder press op het toestel': 'Shoulder press machine', 'Arnold press met dumbbells': 'Arnold press', 'Push press met dumbbells': 'Dumbbell push press',
 'Zijwaarts heffen met dumbbells': 'Lateral raise', 'Zijwaarts heffen aan de kabel': 'Cable lateral raise', 'Zijwaarts heffen op het toestel': 'Lateral raise machine',
 'Voorwaarts heffen met dumbbell': 'Front raise', 'Rear fly met dumbbells': 'Rear delt fly', 'Rear delt fly aan de kabel': 'Cable rear delt fly',
 'Reverse flyes op het toestel': 'Reverse fly machine', 'Upright row met langhalter': 'Upright row', 'Shrug met langhalter': 'Barbell shrug',
 'Shrug met dumbbells': 'Dumbbell shrug', 'Curl met langhalter': 'Barbell curl', 'Curl met EZ-stang': 'EZ-bar curl', 'Hammer curl met dumbbells': 'Hammer curl',
 'Biceps curl op het toestel': 'Biceps curl machine', 'Curl aan de kabel': 'Cable curl', 'Biceps curl met dumbbells': 'Dumbbell curl',
 'Triceps pushdown met touw': 'Rope triceps pushdown', 'Triceps extension boven het hoofd aan het touw': 'Overhead triceps extension',
 'Triceps kickback met dumbbell': 'Triceps kickback', 'Dips aan de brug': 'Dips', 'Dips (tricepsversie)': 'Triceps dips', 'Dips (borstversie)': 'Chest dips',
 'Tricepsdip tussen twee banken': 'Bench dips', 'Flyes met dumbbells': 'Dumbbell fly', 'Fly aan de kabel op middenhoogte': 'Cable fly',
 'Bench press op het toestel': 'Chest press machine', 'Pullover met dumbbell': 'Dumbbell pullover', 'Beenpers': 'Leg press', 'Leg extensions': 'Leg extension',
 'Liggende leg curls': 'Lying leg curl', 'Zittende leg curl': 'Seated leg curl', 'Hip thrust met langhalter': 'Hip thrust',
 'Glute bridge met langhalter': 'Barbell glute bridge', 'Lunges met dumbbells': 'Dumbbell lunges', 'Wandelende lunge': 'Walking lunges',
 'Wandelende lunges met langhalter': 'Barbell walking lunges', 'Reverse lunge met dumbbells': 'Reverse lunges', 'Split squat met dumbbells': 'Dumbbell split squat',
 'Split squats': 'Split squat', 'Step-up met dumbbells': 'Step-ups', 'Step-ups met langhalter': 'Barbell step-ups',
 'Staand kuitheffen op het toestel': 'Standing calf raise machine', 'Zittend kuitheffen': 'Seated calf raise', 'Hyperextensions (rugstrekkers)': 'Back extensions',
 'Hangend benen heffen': 'Hanging leg raises', 'Crunch op de grond': 'Crunches', 'Crunches met gewicht': 'Weighted crunches',
 'Crunch aan de kabel op de knieën': 'Cable crunch', 'Russian twist met gewicht': 'Russian twist', 'Ab roller': 'Ab wheel rollout',
 'Thruster met langhalter': 'Thrusters', 'SkiErg (ergometer)': 'SkiErg', 'Good morning met langhalter': 'Barbell good morning',
}
# doubles of a renamed or basic exercise, and the odd ones
HIDE = [
 'Incline press met dumbbells', 'Sumo deadlift met langhalter', 'Roemeense deadlift met langhalter', 'Deadlift met gestrekte benen, langhalter',
 'Voorovergebogen roeien met één dumbbell', 'Zijwaarts heffen', 'Fly met dumbbells', 'Chest press op het toestel', 'Leg extension op het toestel',
 'Liggende leg curl op het toestel', 'Zittende leg curl op het toestel', 'Step-up met langhalter', 'Zittend kuitheffen op het toestel',
 'Rugstrekken (hyperextension)', 'Crunch met gewicht', 'Box jumps na elkaar', 'Deadlift met een auto', 'Autostuur (car drivers)', 'Cocons', 'Handfiets',
 'Halve sprinkhaan', 'Skin the cat', 'Back squat met langhalter', 'Squat met gewicht', 'Squat op balanskussen', 'Impossible dips', 'Stalder press', 'Vlag (human flag)', 'Kettlebell piratenschepen', 'Kettlebell piratenbenen',
]
ODD = (r'variant|met een auto|kettingen|bradford|zercher|jefferson|guillotine|gironda|gorilla|riksja|pin press|board press|omgekeerde band|kikker|'
       r'anderson|cocon|sots|dikke stang|landmine 180|tate press|jm press|spoto|kroc|meadows|stalder|planche|front lever|back lever|human flag|'
       r'dragon flag|sissy|muscle.?up|kipping|windmill|halve sprinkhaan|handfiets|skin the cat|impossible|arm blaster|achteraanzicht|zijaanzicht|pov\)')

def q(s): return "'" + s.replace("'", "''") + "'"

if __name__ == '__main__':
    assert len(set(RENAME.values())) == len(RENAME), 'two exercises to one name'
    pairs = ', '.join(f'({q(a)}, {q(b)})' for a, b in RENAME.items())
    sql = f"""-- Library names the way trainers say them, odd variants and doubles hidden. Made by supabase/seed/exercise_names_normal.py.
alter table public.exercises add column if not exists hidden boolean not null default false;
create temp table rename_map (old text primary key, new text not null);
insert into rename_map (old, new) values {pairs};

-- only where the old name is a library exercise and the new name is not taken by another one
delete from rename_map r where not exists (select 1 from public.exercises e where e.owner_id is null and e.name = r.old)
  or exists (select 1 from public.exercises e where e.owner_id is null and lower(e.name) = lower(r.new) and e.name <> r.old);
-- the old name keeps finding the exercise (history, plans written before)
insert into public.exercise_aliases (alias, exercise_id)
  select lower(r.old), e.id from rename_map r join public.exercises e on e.owner_id is null and e.name = r.old
  on conflict (alias) do update set exercise_id = excluded.exercise_id;
update public.exercises e set name = r.new from rename_map r where e.owner_id is null and e.name = r.old;
-- what was logged, planned or recorded under the old name moves along, so progress stays together
update public.workout_exercises x set exercise_name = r.new from rename_map r where x.exercise_name = r.old;
update public.plan_items x set exercise_name = r.new from rename_map r where x.exercise_name = r.old;
update public.personal_records x set exercise_name = r.new from rename_map r where x.exercise_name = r.old;
update public.training_maxes x set exercise_name = r.new from rename_map r where x.exercise_name = r.old
  and not exists (select 1 from public.training_maxes t where t.athlete_id = x.athlete_id and lower(t.exercise_name) = lower(r.new));
-- the program names now match exactly: the list entries for them are no longer needed, but harmless

update public.exercises set hidden = true where owner_id is null and (name ~* {q(ODD)} or name in ({', '.join(q(h) for h in HIDE)}));
drop table rename_map;
"""
    open(os.path.join(ROOT, 'supabase/migrations/20261210050000_exercise_names_normal.sql'), 'w').write(sql)

    # the generator uses the same names, and leaves out what the library hides
    p = os.path.join(ROOT, 'apps/web/public/generator.json')
    d = json.load(open(p))
    odd = re.compile(ODD, re.I)
    taken = {e['n'] for e in d['ex']}
    n_ren = n_hid = 0
    for key in ('ex', 'stretch'):
        out = []
        for e in d[key]:
            if odd.search(e['n']) or e['n'] in HIDE:
                n_hid += 1; continue
            new = RENAME.get(e['n'])
            if new and new not in taken:
                e['n'] = new; n_ren += 1
            out.append(e)
        d[key] = out
    json.dump(d, open(p, 'w'), ensure_ascii=False, separators=(',', ':'))
    print(len(RENAME), 'renames,', len(HIDE), 'hidden by name; generator:', n_ren, 'renamed,', n_hid, 'left out')
