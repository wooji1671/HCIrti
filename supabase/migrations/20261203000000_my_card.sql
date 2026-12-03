-- My own card, on a device that did not make it.
--
-- The card and its short id live on the account (20261129000000_cards.sql), but
-- only the device that pressed "create my card" knew the id: get_card needs it,
-- and login() does not return it. So the same account on another device showed
-- the game as played and the card as not made.
--
-- get_my_card returns the account holder's own card and its id (bearer token,
-- like save_card), so the app can show it on every device the player logs in
-- on. No row when the account has no card yet.

create or replace function public.get_my_card(p_token uuid)
returns table (card jsonb, card_slug text)
language sql
security definer
set search_path = public, extensions
stable
as $$
  select a.card, a.card_slug
  from public.accounts a
  where a.token = p_token
    and a.card is not null
    and a.card_slug is not null;
$$;

revoke all on function public.get_my_card(uuid) from public;
grant execute on function public.get_my_card(uuid) to anon, authenticated;
