-- Counts of the question page: only through the function, only signed in, and only tidy keys.
begin;
insert into auth.users (id, email) values ('fa000000-0000-0000-0000-000000000001', 'faq@trainbord.test');
set local role authenticated;
select set_config('request.jwt.claim.sub', 'fa000000-0000-0000-0000-000000000001', true);
select public.faq_opened('creatine'); select public.faq_opened('creatine'); select public.faq_opened('Drop Table'); select public.faq_opened(null);
do $$ begin
  assert (select times from public.faq_counts where key = 'creatine') = 2, 'counted twice';
  assert (select count(*) from public.faq_counts) = 1, 'only tidy keys';
  begin update public.faq_counts set times = 999; raise exception 'could change the counts'; exception when insufficient_privilege then null; end;
  begin insert into public.faq_counts values ('x1', 5); raise exception 'could add counts'; exception when insufficient_privilege then null; end;
end $$;
select set_config('request.jwt.claim.sub', '', true);
select public.faq_opened('creatine');
do $$ begin assert (select times from public.faq_counts where key = 'creatine') = 2, 'not without an account'; end $$;
reset role; set local role anon;
do $$ begin begin perform * from public.faq_counts; raise exception 'anon could read'; exception when insufficient_privilege then null; end;
  begin perform public.faq_opened('creatine'); raise exception 'anon could count'; exception when insufficient_privilege then null; end; end $$;
rollback;
