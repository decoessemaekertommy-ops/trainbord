-- Rollback of 20261211130000_invite_codes.sql (codes and invite links). Run the later down scripts first.
-- Lost: invite links and the log of attempts. Coach codes on company_members stay (they belong to phase 1).
begin;
drop function if exists public.redeem_code(text), public.renew_coach_code(uuid), public.create_invite_code(uuid, text, int, int), private.norm_code(text);
drop table if exists public.code_redemptions, public.invite_codes;
do $$ begin if to_regclass('supabase_migrations.schema_migrations') is not null then delete from supabase_migrations.schema_migrations where version = '20261211130000'; end if; end $$;
commit;
