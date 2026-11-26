-- On Supabase, pgcrypto lives in the "extensions" schema, so the account
-- functions must have it on their search_path to find crypt()/gen_salt().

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
set search_path = public, extensions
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

create or replace function public.save_progress(p_token uuid, p_scene text, p_answers jsonb)
returns void
language sql
security definer
set search_path = public, extensions
as $$
  update public.accounts
  set current_scene_id = p_scene,
      answers = coalesce(p_answers, '{}'::jsonb),
      updated_at = now(),
      last_seen_at = now()
  where token = p_token;
$$;
