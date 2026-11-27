-- Card collection: cards a player collected by scanning other players' QR codes.
-- Rows are only reachable through the security definer functions below
-- (RLS on, no policies): a player reads and writes their own collection with
-- their bearer token.

create table if not exists public.card_collections (
  account_id   uuid not null references public.accounts(id) on delete cascade,
  card_slug    text not null,
  collected_at timestamptz not null default now(),
  primary key (account_id, card_slug)
);
alter table public.card_collections enable row level security;

-- Collect the card with this slug; returns the card (null if no such card).
-- Collecting your own card, or one already collected, changes nothing.
create or replace function public.collect_card(p_token uuid, p_slug text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_account uuid;
  v_owner   uuid;
  v_card    jsonb;
begin
  select a.id into v_account from public.accounts a where a.token = p_token;
  if not found then
    raise exception 'unknown token';
  end if;

  select a.id, a.card into v_owner, v_card from public.accounts a where a.card_slug = p_slug;
  if v_card is null then
    return null;
  end if;

  if v_owner <> v_account then
    insert into public.card_collections (account_id, card_slug)
    values (v_account, p_slug)
    on conflict do nothing;
  end if;
  return v_card;
end;
$$;

-- The player's collection, newest first, with each card's current content.
create or replace function public.get_collection(p_token uuid)
returns table (card_slug text, card jsonb, collected_at timestamptz)
language sql
security definer
set search_path = public, extensions
stable
as $$
  select c.card_slug, a.card, c.collected_at
  from public.card_collections c
  join public.accounts me on me.id = c.account_id and me.token = p_token
  join public.accounts a on a.card_slug = c.card_slug
  order by c.collected_at desc;
$$;

revoke all on function public.collect_card(uuid, text) from public;
revoke all on function public.get_collection(uuid) from public;
grant execute on function public.collect_card(uuid, text) to anon, authenticated;
grant execute on function public.get_collection(uuid) to anon, authenticated;
