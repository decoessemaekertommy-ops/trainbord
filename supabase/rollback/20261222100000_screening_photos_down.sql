-- Rolls back 20261222100000_screening_photos. Drops the photo paths of screenings; the files stay in storage.
drop trigger if exists assessment_photos on public.coach_assessments;
drop function if exists private.assessment_photos();
alter table public.coach_assessments drop column if exists photos;
