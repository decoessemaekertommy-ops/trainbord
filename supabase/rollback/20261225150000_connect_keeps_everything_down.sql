-- To go back: run the older definitions of accept_coach_invite, guard_check_in, check_intake_response, workout_video_guard,
-- test_result_photos, assessment_photos and video_athlete again from their own migrations, then the lines below.
-- Do NOT do this once a client has accepted an invite: athlete_moves says whose the photos in an old folder are,
-- and without it nobody can open them. This stops by itself in that case.
do $$ begin if exists (select 1 from private.athlete_moves) then raise exception 'athlete_moves is in use: do not roll back'; end if; end $$;
drop function if exists private.athlete_now(uuid);
drop table if exists private.athlete_moves;
