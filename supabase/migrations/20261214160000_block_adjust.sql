-- A program adapted to how someone is doing, for one block (from the follow-up review, approved by the coach,
-- or automatically from session feedback for people training without a coach). Stored on the person's assignment;
-- the program itself never changes. The app applies it to the targets of their own planned sessions.
alter table public.plan_assignments add column block_adjust jsonb
  check (block_adjust is null or (jsonb_typeof(block_adjust) = 'object' and pg_column_size(block_adjust) < 8000
    and block_adjust->>'source' in ('coach', 'auto')));

-- What a coach approved stays: the person can set or undo only automatic adjustments.
create or replace function private.guard_block_adjust() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.block_adjust is not distinct from (case when tg_op = 'UPDATE' then old.block_adjust end) then return new; end if;
  if private.coaches_row(new.company_id, new.athlete_id) then return new; end if;
  if (tg_op = 'UPDATE' and coalesce(old.block_adjust->>'source', 'auto') <> 'auto') or coalesce(new.block_adjust->>'source', 'auto') <> 'auto' then
    raise exception 'only the coach changes an adjustment they approved' using errcode = '42501';
  end if;
  return new;
end $$;
create trigger guard_block_adjust before insert or update of block_adjust on public.plan_assignments
  for each row execute function private.guard_block_adjust();
