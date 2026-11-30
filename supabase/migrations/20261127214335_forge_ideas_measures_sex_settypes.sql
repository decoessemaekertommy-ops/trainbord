alter table public.clients add column sex text not null default '' check (sex in ('', 'm', 'v'));
alter table public.clients add column measures jsonb not null default '[]'::jsonb check (jsonb_typeof(measures) = 'array');
alter table public.set_logs add column set_type text not null default '' check (set_type in ('', 'w', 'd'));
create or replace function public.sync_set_logs() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  delete from public.set_logs where session_id = new.id;
  if new.status = 'done' then
    insert into public.set_logs (trainer_id, session_id, client_id, performed_at, exercise_pos, exercise_name, set_no, kg, reps, rpe, set_type)
    select new.trainer_id, new.id, c.cid, coalesce(new.started_at, now()), e.pos - 1, left(e.ex->>'n', 120), s.no,
           least(500, greatest(0, coalesce(nullif(s.st->>'kg','')::numeric, 0))),
           (s.st->>'reps')::int,
           case when nullif(s.st->>'rpe','') is null then null else least(10, greatest(1, (s.st->>'rpe')::numeric)) end,
           case when s.st->>'t' in ('w','d') then s.st->>'t' else '' end
    from jsonb_array_elements(new.exercises) with ordinality e(ex, pos)
    cross join unnest(new.client_ids) c(cid)
    cross join lateral jsonb_array_elements(coalesce(e.ex->'log'->(c.cid::text), '[]'::jsonb)) with ordinality s(st, no)
    where (s.st->>'ok')::boolean is true
      and (s.st->>'reps') ~ '^\d+$' and (s.st->>'reps')::int between 1 and 100
      and exists (select 1 from public.clients k where k.id = c.cid);
  end if;
  return new;
end $$;
revoke execute on function public.sync_set_logs() from public, anon, authenticated;
