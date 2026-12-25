-- Takes copying a week and the fault list away again. Copied weeks stay in the programs; the fault list is lost.
drop function if exists public.copy_week(uuid, int, int, int);
drop function if exists public.admin_app_errors();
drop function if exists public.log_app_error(text, text, text, text);
drop table if exists public.app_errors;
