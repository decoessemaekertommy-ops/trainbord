-- The posture and movement screening, a fourth kind of coach assessment next to the intake, the review and the
-- nutrition talk. Its answers live in the same answers object; only the allowed kinds change.
alter table public.coach_assessments drop constraint coach_assessments_kind_check;
alter table public.coach_assessments add constraint coach_assessments_kind_check check (kind in ('intake', 'review', 'nutrition', 'screening'));
