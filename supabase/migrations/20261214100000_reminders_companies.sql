-- Reminders with companies: sessions and check-ins of a deactivated company no longer remind the person.
-- (Reminders only ever go to the person about their own sessions; nothing crosses between companies.)
do $$ declare src text; n int := 0; begin
  src := pg_get_functiondef('public.due_reminders(timestamptz)'::regprocedure);
  if position('where ca.athlete_id = a.id and ca.status = ''active''' in src) > 0 then n := n + 1; end if;
  if position('join public.workouts w on w.athlete_id = a.id and w.status = ''planned''' in src) > 0 then n := n + 1; end if;
  if n <> 2 then raise exception 'due_reminders is not as expected'; end if;
  src := replace(src, 'where ca.athlete_id = a.id and ca.status = ''active''',
    'where ca.athlete_id = a.id and ca.status = ''active'' and not exists (select 1 from public.companies co where co.id = ca.company_id and co.status <> ''active'')');
  src := replace(src, 'join public.workouts w on w.athlete_id = a.id and w.status = ''planned''',
    'join public.workouts w on w.athlete_id = a.id and w.status = ''planned'' and not exists (select 1 from public.companies co where co.id = w.company_id and co.status <> ''active'')');
  execute src;
end $$;
