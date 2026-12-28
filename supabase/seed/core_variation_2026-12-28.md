# Core variation in the library programs (2026-12-28)

574 rows of `plan_items` in 46 public programs got another core exercise. Every two weeks and every workout another one, in the
same job (front, turn, side, curl, back), with only what the program already asks for (material, level, phase).
Left alone: posture programs, "Gezonde rug", 50-plus, private programs, and programs somebody is already doing.

The old rows are in `private.core_variation_20261228` (`old` is the whole row). Going back:

    update public.plan_items i set exercise_name = v.old->>'exercise_name', notes = v.old->>'notes', tempo = v.old->>'tempo', sets = (v.old->>'sets')::int,
      reps_min = (v.old->>'reps_min')::int, reps_max = (v.old->>'reps_max')::int, duration_s = (v.old->>'duration_s')::int
    from private.core_variation_20261228 v where v.item_id = i.id and i.exercise_name = v.new_name;
