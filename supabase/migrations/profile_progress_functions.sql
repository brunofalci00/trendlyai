-- Profile insights helpers: streak calculation and next action recommendation
-- Run this script in Supabase after pulling latest app changes.

create or replace function public.get_user_streak_days(p_user_id uuid, p_window integer default 60)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  streak integer := 0;
  day_cursor date := timezone('utc', now())::date;
begin
  if auth.uid() is not null and auth.uid() <> p_user_id then
    raise exception 'access denied for user %', p_user_id;
  end if;

  if not exists (
    select 1
    from public.user_module_progress ump
    where ump.user_id = p_user_id
      and ump.is_completed
      and timezone('utc', ump.completed_at)::date = day_cursor
  ) then
    return 0;
  end if;

  while streak < coalesce(p_window, 60) loop
    exit when not exists (
      select 1
      from public.user_module_progress ump
      where ump.user_id = p_user_id
        and ump.is_completed
        and timezone('utc', ump.completed_at)::date = day_cursor
    );
    streak := streak + 1;
    day_cursor := day_cursor - interval '1 day';
  end loop;

  return streak;
end;
$$;

grant execute on function public.get_user_streak_days(uuid, integer) to authenticated;

create or replace function public.get_next_action_recommendation(p_user_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_track record;
  v_module record;
  v_progress numeric := 0;
  v_action_text text;
  v_description text;
  v_action_url text;
begin
  if auth.uid() is not null and auth.uid() <> p_user_id then
    raise exception 'access denied for user %', p_user_id;
  end if;

  select ut.track_id,
         ut.progress_percentage,
         coalesce(ut.last_accessed, ut.completed_at, ut.started_at) as ref_time,
         t.title,
         t.description
    into v_track
  from public.user_tracks ut
  join public.tracks t on t.id = ut.track_id
  where ut.user_id = p_user_id
    and coalesce(ut.progress_percentage, 0) < 100
  order by coalesce(ut.progress_percentage, 0) desc,
           ref_time desc nulls last
  limit 1;

  if v_track.track_id is null then
    select ut.track_id,
           ut.progress_percentage,
           coalesce(ut.last_accessed, ut.completed_at, ut.started_at) as ref_time,
           t.title,
           t.description
      into v_track
    from public.user_tracks ut
    join public.tracks t on t.id = ut.track_id
    where ut.user_id = p_user_id
    order by ref_time desc nulls last
    limit 1;
  end if;

  if v_track.track_id is null then
    return null;
  end if;

  v_progress := coalesce(v_track.progress_percentage, 0);

  select tm.id,
         tm.title,
         tm.order_index
    into v_module
  from public.track_modules tm
  left join public.user_module_progress ump
    on ump.module_id = tm.id
   and ump.user_id = p_user_id
   and ump.is_completed = true
  where tm.track_id = v_track.track_id
    and ump.id is null
  order by tm.order_index
  limit 1;

  if v_module.id is null then
    select tm.id,
           tm.title,
           tm.order_index
      into v_module
    from public.track_modules tm
    where tm.track_id = v_track.track_id
    order by tm.order_index desc
    limit 1;
  end if;

  v_action_text := case
    when v_module.id is not null and v_progress < 100 then 'Retomar módulo'
    else 'Revisar trilha'
  end;

  v_description := case
    when v_module.id is not null and v_progress < 100 then
      format('Você está a %s%% de concluir "%s". Continue com o módulo "%s".',
             v_progress::int,
             v_track.title,
             v_module.title)
    else
      format('Revise os pontos principais da trilha "%s" ou escolha uma nova jornada.', v_track.title)
  end;

  v_action_url := case
    when v_module.id is not null then format('/tracks/%s?module=%s', v_track.track_id, v_module.id)
    else format('/tracks/%s', v_track.track_id)
  end;

  return jsonb_build_object(
    'id', coalesce(v_module.id, v_track.track_id),
    'track_id', v_track.track_id,
    'track_title', v_track.title,
    'module_id', v_module.id,
    'module_title', v_module.title,
    'description', v_description,
    'action_text', v_action_text,
    'action_url', v_action_url,
    'priority', 'high',
    'category', 'learning-progression',
    'created_at', timezone('utc', now())
  );
end;
$$;

grant execute on function public.get_next_action_recommendation(uuid) to authenticated;

create index if not exists idx_user_tracks_user_progress
  on public.user_tracks (user_id, progress_percentage);

create index if not exists idx_user_module_progress_user_track_module
  on public.user_module_progress (user_id, track_id, module_id);

create index if not exists idx_user_module_progress_user_completed_at
  on public.user_module_progress (user_id, is_completed, completed_at);

-- Harden user_notifications RLS to authenticated users only
alter table public.user_notifications enable row level security;

drop policy if exists "user_notifications_select_own" on public.user_notifications;
create policy "user_notifications_select_own"
  on public.user_notifications
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "user_notifications_update_read" on public.user_notifications;
create policy "user_notifications_update_read"
  on public.user_notifications
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
