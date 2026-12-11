-- A nutrition advice talk, next to the intake and the follow-up review.
alter table public.workouts drop constraint workouts_purpose_check;
alter table public.workouts add constraint workouts_purpose_check check (purpose in ('intake', 'review', 'nutrition'));
alter table public.coach_assessments drop constraint coach_assessments_kind_check;
alter table public.coach_assessments add constraint coach_assessments_kind_check check (kind in ('intake', 'review', 'nutrition'));
