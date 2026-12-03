-- The start screen's two numbers (Figma frames 시작화면-2 and -3), counted when asked:
--   players: accounts that have a result (the same people get_type_stats counts);
--   cards:   cards kept in players' collections, all collections together
--            (a card whose owner no longer has it is in no collection either).
-- Aggregates only, through a security definer function: no row is readable.
create or replace function public.get_start_stats()
returns table (players bigint, cards bigint)
language sql
security definer
set search_path = public, extensions
stable
as $$
  select
    (select count(*) from public.accounts a where a.type_code is not null)::bigint,
    (select count(*) from public.card_collections c join public.accounts a on a.card_slug = c.card_slug)::bigint;
$$;

revoke all on function public.get_start_stats() from public;
grant execute on function public.get_start_stats() to anon, authenticated;
