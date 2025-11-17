-- TrendlyAI Supabase: constraints and indexes for track favorites/progress
-- Ensures fast lookups without duplicating existing unique constraints.

drop index if exists idx_user_tracks_user_track_unique;

create index if not exists idx_user_module_progress_user_track_completed
  on public.user_module_progress (user_id, track_id, is_completed);
