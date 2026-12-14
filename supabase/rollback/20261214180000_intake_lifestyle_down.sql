-- Rollback of 20261214180000_intake_lifestyle.sql: removes the five questions where nobody answered them yet
-- (answers are kept with their question), and the standard intake goes back to what it was.
begin;
delete from public.intake_questions q where q.coach_id is null and q.label in (
  'Has anyone in your close family died suddenly of a heart problem before the age of 50?',
  'Have you had an operation or a serious injury in the last 2 years?',
  'Do you have an allergy your coach should know about?',
  'Do you smoke or vape?',
  'How many alcoholic drinks do you have in a normal week?')
  and not exists (select 1 from public.intake_responses r where r.question_id = q.id);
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
drop function if exists private.add_intake_lifestyle(uuid, uuid);
commit;
