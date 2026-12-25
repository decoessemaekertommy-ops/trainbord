drop trigger if exists training_days_changed on public.athletes;
drop trigger if exists fill_program_days on public.plan_assignments;
drop function if exists private.training_days_changed();
drop function if exists private.fill_program_days();
alter table public.plan_assignments drop column if exists days;
