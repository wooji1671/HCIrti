-- Shareable cards (frame 16 → "명함 이미지").
-- A player's card is stored on their account and published under a short,
-- random slug; the QR code on the card opens /c?id=<slug>. Cards are meant to
-- be shared, so anyone with the slug may read that one card (get_card), and
-- only the account holder (bearer token) may write it (save_card).

alter table public.accounts
  add column if not exists card      jsonb,
  add column if not exists card_slug text unique,
  add column if not exists card_at   timestamptz;

create or replace function public.save_card(p_token uuid, p_card jsonb)
returns text
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_slug text;
begin
  if p_card is null or jsonb_typeof(p_card) <> 'object' or length(p_card::text) > 2000 then
    raise exception 'invalid card';
  end if;

  select a.card_slug into v_slug from public.accounts a where a.token = p_token;
  if not found then
    raise exception 'unknown token';
  end if;

  -- The slug is minted once and kept, so a reprinted QR keeps working.
  if v_slug is null then
    loop
      v_slug := translate(encode(gen_random_bytes(6), 'base64'), '+/', '-_');
      exit when not exists (select 1 from public.accounts a where a.card_slug = v_slug);
    end loop;
  end if;

  update public.accounts
  set card = p_card, card_slug = v_slug, card_at = now()
  where token = p_token;

  return v_slug;
end;
$$;

create or replace function public.get_card(p_slug text)
returns jsonb
language sql
security definer
set search_path = public, extensions
stable
as $$
  select a.card from public.accounts a where a.card_slug = p_slug;
$$;

revoke all on function public.save_card(uuid, jsonb) from public;
revoke all on function public.get_card(text) from public;
grant execute on function public.save_card(uuid, jsonb) to anon, authenticated;
grant execute on function public.get_card(text) to anon, authenticated;
