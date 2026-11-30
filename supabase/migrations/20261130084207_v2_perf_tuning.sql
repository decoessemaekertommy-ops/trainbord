-- v2 performance tuning (Supabase advisors): covering indexes for foreign keys
-- and one permissive policy per action instead of overlapping "for all" policies.

create index if not exists body_metrics_created_by_idx       on public.body_metrics (created_by);
create index if not exists coach_invites_coach_id_idx        on public.coach_invites (coach_id);
create index if not exists coach_invites_used_by_idx         on public.coach_invites (used_by);
create index if not exists coach_notes_athlete_id_idx        on public.coach_notes (athlete_id);
create index if not exists messages_sender_id_idx            on public.messages (sender_id);
create index if not exists personal_records_exercise_id_idx  on public.personal_records (exercise_id);
create index if not exists personal_records_set_id_idx       on public.personal_records (workout_set_id);
create index if not exists plan_assignments_assigned_by_idx  on public.plan_assignments (assigned_by);
create index if not exists plan_items_exercise_id_idx        on public.plan_items (exercise_id);
create index if not exists workouts_assignment_id_idx        on public.workouts (assignment_id);
create index if not exists workouts_created_by_idx           on public.workouts (created_by);
create index if not exists workouts_plan_workout_id_idx      on public.workouts (plan_workout_id);

-- body_metrics
drop policy bm_write on public.body_metrics;
create policy bm_insert on public.body_metrics for insert to authenticated with check (private.can_see_athlete(athlete_id));
create policy bm_update on public.body_metrics for update to authenticated
  using (private.can_see_athlete(athlete_id)) with check (private.can_see_athlete(athlete_id));
create policy bm_delete on public.body_metrics for delete to authenticated using (private.can_see_athlete(athlete_id));

-- plan_items
drop policy pi_write on public.plan_items;
create policy pi_insert on public.plan_items for insert to authenticated with check (
  exists (select 1 from public.plan_workouts pw where pw.id = plan_workout_id and pw.owner_id = (select auth.uid())));
create policy pi_update on public.plan_items for update to authenticated
  using (exists (select 1 from public.plan_workouts pw where pw.id = plan_workout_id and pw.owner_id = (select auth.uid())))
  with check (exists (select 1 from public.plan_workouts pw where pw.id = plan_workout_id and pw.owner_id = (select auth.uid())));
create policy pi_delete on public.plan_items for delete to authenticated using (
  exists (select 1 from public.plan_workouts pw where pw.id = plan_workout_id and pw.owner_id = (select auth.uid())));

-- run_metrics
drop policy rm_write on public.run_metrics;
create policy rm_insert on public.run_metrics for insert to authenticated with check (private.can_write_workout(workout_id));
create policy rm_update on public.run_metrics for update to authenticated
  using (private.can_write_workout(workout_id)) with check (private.can_write_workout(workout_id));
create policy rm_delete on public.run_metrics for delete to authenticated using (private.can_write_workout(workout_id));

-- workout_exercises
drop policy we_write on public.workout_exercises;
create policy we_insert on public.workout_exercises for insert to authenticated with check (private.can_write_workout(workout_id));
create policy we_update on public.workout_exercises for update to authenticated
  using (private.can_write_workout(workout_id)) with check (private.can_write_workout(workout_id));
create policy we_delete on public.workout_exercises for delete to authenticated using (private.can_write_workout(workout_id));

-- workout_sets
drop policy ws_write on public.workout_sets;
create policy ws_insert on public.workout_sets for insert to authenticated with check (
  exists (select 1 from public.workout_exercises we where we.id = workout_exercise_id and private.can_write_workout(we.workout_id)));
create policy ws_update on public.workout_sets for update to authenticated
  using (private.can_write_workout(workout_id))
  with check (exists (select 1 from public.workout_exercises we where we.id = workout_exercise_id and private.can_write_workout(we.workout_id)));
create policy ws_delete on public.workout_sets for delete to authenticated using (private.can_write_workout(workout_id));
