-- Multi-company phase 3: one intake per company. The company's base questions (managed by its admins) and extra
-- questions of a coach (asked of the clients that coach follows). Answers are kept per company and person: a question
-- answered once is not asked again; another company never sees them. The person's sport profile (sport, level, goal,
-- days, equipment) stays one profile for the whole app and is shown at the top of every company's intake.

create table public.intake_templates (
  id          uuid primary key default gen_random_uuid(),
  company_id  uuid not null unique references public.companies(id) on delete cascade,
  name        text not null default 'Intake' check (char_length(name) between 1 and 80),
  intro       text not null default '' check (char_length(intro) <= 600),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table public.intake_questions (
  id          uuid primary key default gen_random_uuid(),
  template_id uuid not null references public.intake_templates(id) on delete cascade,
  company_id  uuid not null references public.companies(id) on delete cascade,
  coach_id    uuid references auth.users(id) on delete cascade,      -- null = a base question of the company
  section     text not null default '' check (char_length(section) <= 60),
  label       text not null check (char_length(label) between 1 and 300),
  hint        text not null default '' check (char_length(hint) <= 300),
  kind        text not null check (kind in ('text', 'long', 'choice', 'yesno', 'scale', 'number')),
  options     jsonb not null default '[]' check (jsonb_typeof(options) = 'array' and jsonb_array_length(options) <= 20),
  required    boolean not null default false,
  sensitive   boolean not null default false,                         -- health: shown with care, never copied between companies
  position    int not null default 0,
  active      boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index intake_questions_company on public.intake_questions (company_id, active, position);

create table public.intake_responses (
  id           uuid primary key default gen_random_uuid(),
  company_id   uuid not null references public.companies(id) on delete cascade,
  athlete_id   uuid not null references public.athletes(id) on delete cascade,
  question_id  uuid not null references public.intake_questions(id) on delete cascade,
  value        jsonb not null check (pg_column_size(value) < 8000),
  answered_by  uuid references auth.users(id) on delete set null,
  answered_at  timestamptz not null default now(),
  unique (company_id, athlete_id, question_id)
);
create index intake_responses_athlete on public.intake_responses (athlete_id, company_id);

create trigger intake_templates_touch before update on public.intake_templates for each row execute function public.touch_updated_at();
create trigger intake_questions_touch before update on public.intake_questions for each row execute function public.touch_updated_at();

-- a question belongs to its template's company; an answer to a question of that same company
create or replace function private.check_intake_question() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  new.company_id := (select t.company_id from public.intake_templates t where t.id = new.template_id);
  return new;
end $$;
create trigger check_intake_question before insert or update on public.intake_questions for each row execute function private.check_intake_question();
create or replace function private.check_intake_response() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.intake_questions q where q.id = new.question_id and q.company_id = new.company_id) then
    raise exception 'question of another company' using errcode = '23514';
  end if;
  new.answered_by := coalesce((select auth.uid()), new.answered_by);
  new.answered_at := now();
  return new;
end $$;
create trigger check_intake_response before insert or update on public.intake_responses for each row execute function private.check_intake_response();

/** Does this question apply to this person: a base question, or one of a coach who follows them in that company. */
create or replace function private.question_for(p_question uuid, p_athlete uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.intake_questions q where q.id = p_question
                 and (q.coach_id is null or exists (select 1 from public.coach_athletes ca where ca.coach_id = q.coach_id
                      and ca.athlete_id = p_athlete and ca.company_id = q.company_id and ca.status <> 'ended')))
$$;
grant execute on function private.question_for(uuid, uuid) to authenticated;

alter table public.intake_templates enable row level security;
alter table public.intake_questions enable row level security;
alter table public.intake_responses enable row level security;

create policy it_select on public.intake_templates for select to authenticated
  using (private.is_company_coach(company_id) or private.is_client_of(company_id, private.my_athlete_id()));
create policy it_update on public.intake_templates for update to authenticated
  using (private.is_company_admin(company_id)) with check (private.is_company_admin(company_id));

-- coaches see all questions of their company; a client sees the active ones that apply to them
create policy iq_select on public.intake_questions for select to authenticated using (
  private.is_company_coach(company_id)
  or (active and private.is_client_of(company_id, private.my_athlete_id()) and private.question_for(id, private.my_athlete_id())));
-- base questions: the company's admins; extra questions: the coach who asks them
create policy iq_insert on public.intake_questions for insert to authenticated with check (
  (coach_id is null and private.is_company_admin(company_id)) or (coach_id = (select auth.uid()) and private.is_company_coach(company_id)));
create policy iq_update on public.intake_questions for update to authenticated
  using ((coach_id is null and private.is_company_admin(company_id)) or (coach_id = (select auth.uid()) and private.is_company_coach(company_id)))
  with check ((coach_id is null and private.is_company_admin(company_id)) or (coach_id = (select auth.uid()) and private.is_company_coach(company_id)));
-- questions are switched off, not deleted: their answers stay readable

create policy ir_select on public.intake_responses for select to authenticated
  using (private.is_self(athlete_id) or private.coaches_row(company_id, athlete_id));
create policy ir_insert on public.intake_responses for insert to authenticated with check (
  (private.is_self(athlete_id) and private.is_client_of(company_id, athlete_id) and private.question_for(question_id, athlete_id))
  or private.coaches_row(company_id, athlete_id));
create policy ir_update on public.intake_responses for update to authenticated
  using (private.is_self(athlete_id) or private.coaches_row(company_id, athlete_id))
  with check (private.is_self(athlete_id) or private.coaches_row(company_id, athlete_id));

grant select, update on public.intake_templates to authenticated;
grant select, insert, update on public.intake_questions to authenticated;
grant select, insert, update on public.intake_responses to authenticated;

/** The standard intake every company starts with; its admins change it afterwards. */
create or replace function private.ensure_intake_template(p_company uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare t uuid;
begin
  select id into t from public.intake_templates where company_id = p_company;
  if t is not null then return t; end if;
  insert into public.intake_templates (company_id, intro)
  values (p_company, 'A few questions so your coach knows where you start. About 5 minutes. You can change your answers later.')
  returning id into t;
  insert into public.intake_questions (template_id, company_id, section, label, hint, kind, options, required, sensitive, position) values
   (t, p_company, 'Your goal', 'What do you want to reach with your training?', 'In your own words: "run 10 km without stopping", "a stronger back", "feel fitter".', 'long', '[]', true, false, 10),
   (t, p_company, 'Your goal', 'Why now? What makes it important to you?', '', 'long', '[]', false, false, 20),
   (t, p_company, 'Your goal', 'Is there a date or event you train for?', 'A race, a holiday, a wedding… or none.', 'text', '[]', false, false, 30),
   (t, p_company, 'Health check', 'Has a doctor ever told you that you have a heart condition or high blood pressure?', '', 'yesno', '[]', true, true, 110),
   (t, p_company, 'Health check', 'Do you feel pain or pressure in your chest at rest, in daily life or when you exercise?', '', 'yesno', '[]', true, true, 120),
   (t, p_company, 'Health check', 'Have you lost your balance through dizziness, or fainted, in the last 12 months?', '', 'yesno', '[]', true, true, 130),
   (t, p_company, 'Health check', 'Do you have another long-term condition, such as diabetes, asthma or epilepsy?', '', 'yesno', '[]', true, true, 140),
   (t, p_company, 'Health check', 'Do you take medication for a long-term condition?', '', 'yesno', '[]', true, true, 150),
   (t, p_company, 'Health check', 'Do you have a problem with a bone, joint, muscle or tendon that could get worse if you train more?', '', 'yesno', '[]', true, true, 160),
   (t, p_company, 'Health check', 'Has a doctor ever said you should only exercise under medical supervision?', '', 'yesno', '[]', true, true, 170),
   (t, p_company, 'Health check', 'Are you pregnant, or did you give birth in the last 6 months?', '', 'yesno', '[]', true, true, 180),
   (t, p_company, 'Health check', 'Pain, injuries or anything else your coach should know?', 'Where, since when, during which movements. Leave empty if nothing.', 'long', '[]', false, true, 190),
   (t, p_company, 'Life around training', 'Work and schedule', 'Shifts, travel, kids, busy periods.', 'long', '[]', false, false, 210),
   (t, p_company, 'Life around training', 'How well do you sleep?', '', 'scale', '["Bad","Good"]', false, false, 220),
   (t, p_company, 'Life around training', 'How much stress do you have?', '', 'scale', '["Low","High"]', false, false, 230),
   (t, p_company, 'Life around training', 'What has worked for you before, and what has not?', 'Earlier sports, coaches, apps or programs.', 'long', '[]', false, false, 240);
  return t;
end $$;
revoke all on function private.ensure_intake_template(uuid) from public, anon, authenticated;

create or replace function private.on_company_created() returns trigger language plpgsql security definer set search_path = '' as $$
begin perform private.ensure_intake_template(new.id); return null; end $$;
create trigger company_intake after insert on public.companies for each row execute function private.on_company_created();
do $$ declare c uuid; begin for c in select id from public.companies loop perform private.ensure_intake_template(c); end loop; end $$;

/** What is left to answer for one person at one company: { total, answered, required_left }. For the client and their coaches. */
create or replace function public.intake_status(p_company uuid, p_athlete uuid default null) returns jsonb
language sql stable security definer set search_path = '' as $$
  with who as (select coalesce(p_athlete, private.my_athlete_id()) a),
  q as (select q.id, q.required from public.intake_questions q, who
         where q.company_id = p_company and q.active and private.question_for(q.id, who.a)
           and (private.is_self(who.a) or private.coaches_row(p_company, who.a)) and private.is_client_of(p_company, who.a))
  select jsonb_build_object('total', count(*), 'answered', count(r.id),
                            'required_left', count(*) filter (where q.required and r.id is null))
    from q left join public.intake_responses r on r.question_id = q.id and r.company_id = p_company and r.athlete_id = (select a from who)
$$;
revoke all on function public.intake_status(uuid, uuid) from public, anon;
grant execute on function public.intake_status(uuid, uuid) to authenticated;

-- existing health checks (one per person, filled in before companies existed) become the answers at the
-- companies they were already client of, so nobody answers them twice
insert into public.intake_responses (company_id, athlete_id, question_id, value, answered_at)
select cc.company_id, hs.athlete_id, q.id, to_jsonb((hs.answers ->> k.key)::boolean), coalesce(hs.completed_at, now())
  from public.health_screenings hs
  join public.company_clients cc on cc.athlete_id = hs.athlete_id
  join (values ('heart', 110), ('chest', 120), ('dizzy', 130), ('chronic', 140), ('meds', 150), ('joints', 160), ('supervised', 170), ('pregnant', 180)) k(key, pos) on hs.answers ? k.key
  join public.intake_questions q on q.company_id = cc.company_id and q.coach_id is null and q.position = k.pos
on conflict do nothing;
