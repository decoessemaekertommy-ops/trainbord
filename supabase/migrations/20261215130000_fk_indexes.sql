-- Indexes for the 19 foreign keys the performance advisor flagged as unindexed. Without them a delete or update of the
-- parent row (a user, a company, a question) scans the whole child table, and joins on them are slower. Only adds
-- indexes: no data or behaviour changes.

create index if not exists class_bookings_workout_id_fk on public.class_bookings (workout_id);
create index if not exists client_invites_trainer_id_fk on public.client_invites (trainer_id);
create index if not exists client_invites_used_by_fk on public.client_invites (used_by);
create index if not exists code_redemptions_coach_id_fk on public.code_redemptions (coach_id);
create index if not exists code_redemptions_company_id_fk on public.code_redemptions (company_id);
create index if not exists code_redemptions_invite_id_fk on public.code_redemptions (invite_id);
create index if not exists companies_created_by_fk on public.companies (created_by);
create index if not exists company_clients_referred_by_fk on public.company_clients (referred_by);
create index if not exists intake_questions_coach_id_fk on public.intake_questions (coach_id);
create index if not exists intake_questions_template_id_fk on public.intake_questions (template_id);
create index if not exists intake_responses_answered_by_fk on public.intake_responses (answered_by);
create index if not exists intake_responses_question_id_fk on public.intake_responses (question_id);
create index if not exists invite_codes_coach_id_fk on public.invite_codes (coach_id);
create index if not exists news_items_source_id_fk on public.news_items (source_id);
create index if not exists recipe_ingredients_food_id_fk on public.recipe_ingredients (food_id);
create index if not exists set_logs_client_id_fk on public.set_logs (client_id);
create index if not exists test_results_company_id_fk on public.test_results (company_id);
create index if not exists training_maxes_updated_by_fk on public.training_maxes (updated_by);
create index if not exists workout_videos_company_id_fk on public.workout_videos (company_id);
