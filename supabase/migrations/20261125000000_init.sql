-- HCIrti initial schema
-- Players sign in anonymously (Supabase "anonymous sign-ins" must be enabled in
-- Authentication > Providers). Every row is owned by auth.uid() and protected
-- with row level security. Aggregate stats are exposed through a
-- SECURITY DEFINER function so that no one can read other players' rows.

create extension if not exists "pgcrypto";

-- Player profile (one per auth user) -----------------------------------------
create table public.profiles (
  id            uuid primary key references auth.users (id) on delete cascade,
  display_name  text not null default '',
  email         text,
  affiliation   text,
  linkedin_url  text,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

-- A play-through. `answers` is {"<sceneId>": "<choiceId>"} -------------------
create table public.game_sessions (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null references auth.users (id) on delete cascade,
  status           text not null default 'in_progress'
                   check (status in ('in_progress', 'completed', 'abandoned')),
  current_scene_id text,
  answers          jsonb not null default '{}'::jsonb,
  locale           text not null default 'en',
  started_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  completed_at     timestamptz
);
create index game_sessions_user_idx on public.game_sessions (user_id, updated_at desc);

-- Final HCIrti result for a completed session --------------------------------
create table public.results (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null references auth.users (id) on delete cascade,
  session_id     uuid not null unique references public.game_sessions (id) on delete cascade,
  type_code      char(4) not null check (type_code ~ '^[TP][SQ][VI][XN]$'),
  -- {"T":2,"P":1,...} pole counts, kept so stats can be recomputed later
  pole_counts    jsonb not null,
  self_traits    text[] not null default '{}',
  collab_traits  text[] not null default '{}',
  card_message   text,
  created_at     timestamptz not null default now()
);
create index results_type_idx on public.results (type_code);
create index results_user_idx on public.results (user_id, created_at desc);

-- updated_at trigger ---------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

create trigger profiles_set_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();
create trigger game_sessions_set_updated_at before update on public.game_sessions
  for each row execute function public.set_updated_at();

-- Row level security ---------------------------------------------------------
alter table public.profiles      enable row level security;
alter table public.game_sessions enable row level security;
alter table public.results       enable row level security;

create policy "profiles: owner read"   on public.profiles for select using (auth.uid() = id);
create policy "profiles: owner insert" on public.profiles for insert with check (auth.uid() = id);
create policy "profiles: owner update" on public.profiles for update using (auth.uid() = id);

create policy "sessions: owner read"   on public.game_sessions for select using (auth.uid() = user_id);
create policy "sessions: owner insert" on public.game_sessions for insert with check (auth.uid() = user_id);
create policy "sessions: owner update" on public.game_sessions for update using (auth.uid() = user_id);

create policy "results: owner read"   on public.results for select using (auth.uid() = user_id);
create policy "results: owner insert" on public.results for insert with check (auth.uid() = user_id);
create policy "results: owner update" on public.results for update using (auth.uid() = user_id);

-- Aggregate stats: "CHI 2027 HCIrti Stats" on the result screen --------------
-- Counts only the latest result per player so re-plays do not double count.
create or replace function public.get_type_stats()
returns table (type_code char(4), player_count bigint, share numeric)
language sql
security definer
set search_path = public
stable
as $$
  with latest as (
    select distinct on (user_id) type_code
    from public.results
    order by user_id, created_at desc
  ),
  counted as (
    select type_code, count(*)::bigint as player_count from latest group by type_code
  ),
  total as (select coalesce(sum(player_count), 0) as n from counted)
  select c.type_code,
         c.player_count,
         round(c.player_count::numeric / nullif(t.n, 0), 4) as share
  from counted c, total t
  order by c.player_count desc, c.type_code;
$$;

grant execute on function public.get_type_stats() to anon, authenticated;
