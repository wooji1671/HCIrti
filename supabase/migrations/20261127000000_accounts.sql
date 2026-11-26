-- Player accounts without e-mail: name + password is the anchor that ties a
-- player to their server data. The same name + password resumes the same
-- account from any device; a different password under the same name is a
-- different player. Passwords are hashed with bcrypt (pgcrypto).
--
-- Clients never touch the table directly (RLS, no policies). They call
-- login() to obtain a bearer token, then pass that token to the other RPCs.

create extension if not exists "pgcrypto";

create table public.accounts (
  id               uuid primary key default gen_random_uuid(),
  name             text not null check (char_length(name) between 1 and 40),
  password_hash    text not null,
  token            uuid not null default gen_random_uuid() unique,
  current_scene_id text,
  answers          jsonb not null default '{}'::jsonb,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  last_seen_at     timestamptz not null default now()
);
create index accounts_name_idx on public.accounts (lower(name));

alter table public.accounts enable row level security;
-- No policies on purpose: all access goes through the security-definer RPCs.

-- Log in, or create the account on first use ----------------------------------
create or replace function public.login(p_name text, p_password text)
returns table (
  account_id uuid,
  token uuid,
  name text,
  current_scene_id text,
  answers jsonb,
  is_new boolean
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_name text := btrim(p_name);
  v_row public.accounts%rowtype;
begin
  if char_length(v_name) < 1 or char_length(p_password) < 4 then
    raise exception 'name and a password of at least 4 characters are required'
      using errcode = '22023';
  end if;

  select * into v_row
  from public.accounts a
  where lower(a.name) = lower(v_name)
    and a.password_hash = crypt(p_password, a.password_hash)
  order by a.created_at
  limit 1;

  if found then
    update public.accounts set last_seen_at = now() where id = v_row.id;
    return query select v_row.id, v_row.token, v_row.name, v_row.current_scene_id, v_row.answers, false;
    return;
  end if;

  insert into public.accounts (name, password_hash)
  values (v_name, crypt(p_password, gen_salt('bf', 10)))
  returning * into v_row;

  return query select v_row.id, v_row.token, v_row.name, v_row.current_scene_id, v_row.answers, true;
end $$;

-- Save where the player is ----------------------------------------------------
create or replace function public.save_progress(p_token uuid, p_scene text, p_answers jsonb)
returns void
language sql
security definer
set search_path = public
as $$
  update public.accounts
  set current_scene_id = p_scene,
      answers = coalesce(p_answers, '{}'::jsonb),
      updated_at = now(),
      last_seen_at = now()
  where token = p_token;
$$;

revoke all on function public.login(text, text) from public;
revoke all on function public.save_progress(uuid, text, jsonb) from public;
grant execute on function public.login(text, text) to anon, authenticated;
grant execute on function public.save_progress(uuid, text, jsonb) to anon, authenticated;
