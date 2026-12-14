-- Rollback of 20261214160000_block_adjust.sql: drops the adjustments (sessions already planned keep their targets).
begin;
drop trigger if exists guard_block_adjust on public.plan_assignments;
drop function if exists private.guard_block_adjust();
alter table public.plan_assignments drop column if exists block_adjust;
commit;
