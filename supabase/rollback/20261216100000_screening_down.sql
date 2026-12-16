-- Back to three kinds without deleting anything: existing screenings stay readable. The old rule is checked against
-- the existing rows only when there are no screenings left.
alter table public.coach_assessments drop constraint coach_assessments_kind_check;
alter table public.coach_assessments add constraint coach_assessments_kind_check check (kind in ('intake', 'review', 'nutrition')) not valid;
do $$ begin
  if not exists (select 1 from public.coach_assessments where kind = 'screening') then
    alter table public.coach_assessments validate constraint coach_assessments_kind_check;
  end if;
end $$;
