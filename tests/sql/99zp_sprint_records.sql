-- Sprints and jumps give no record for repetitions; a lift does.
do $$ declare f text := pg_get_functiondef('private.no_record_for_jumps'::regproc); begin
  if f !~ 'sprint' or f !~ 'jumps' then raise exception 'sprints or jumps would give records'; end if;
end $$;
