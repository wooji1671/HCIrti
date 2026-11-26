-- Result of a play-through: the HCIrti type, kept on the account row
-- (one account = one player = one current result). Re-plays overwrite it.

alter table public.accounts
  add column if not exists type_code char(4) check (type_code ~ '^[TP][SQ][VI][XN]$'),
  add column if not exists result_at timestamptz;

create or replace function public.save_result(p_token uuid, p_type char(4))
returns void
language sql
security definer
set search_path = public, extensions
as $$
  update public.accounts
  set type_code = p_type,
      result_at = now(),
      updated_at = now(),
      last_seen_at = now()
  where token = p_token;
$$;

-- "CHI 2027 HCIrti Stats": share of players per type, one row per account.
create or replace function public.get_type_stats()
returns table (type_code char(4), player_count bigint, share numeric)
language sql
security definer
set search_path = public, extensions
stable
as $$
  with counted as (
    select a.type_code, count(*)::bigint as player_count
    from public.accounts a
    where a.type_code is not null
    group by a.type_code
  ),
  total as (select coalesce(sum(player_count), 0) as n from counted)
  select c.type_code, c.player_count, round(c.player_count::numeric / nullif(t.n, 0), 4) as share
  from counted c, total t
  order by c.player_count desc, c.type_code;
$$;

revoke all on function public.save_result(uuid, char) from public;
revoke all on function public.get_type_stats() from public;
grant execute on function public.save_result(uuid, char) to anon, authenticated;
grant execute on function public.get_type_stats() to anon, authenticated;
