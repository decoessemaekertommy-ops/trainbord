-- The AI program generator was removed; its log table was never used (empty, no references). Its edge function
-- `ai-program` is deleted in the Supabase dashboard (there is no SQL for that).
drop table if exists public.ai_generations;
