-- Rollback of 20261214140000_recovery_flag.sql: the function only reads; dropping it changes no data.
begin;
drop function if exists public.my_recovery_flag();
commit;
