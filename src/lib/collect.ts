"use client";

import { cardRefFromLink, cardRefKey, decodeCard, type CardRef, type PublicCard } from "@/content/card";
import { collectCard } from "@/lib/sync";
import { useGame } from "@/store/game";

/** Is this the player's own card (the one their QR opens)? */
export function isOwnCard(ref: CardRef): boolean {
  const mine = useGame.getState().cardLink;
  const own = mine ? cardRefFromLink(mine) : null;
  return !!own && cardRefKey(own) === cardRefKey(ref);
}

/** Has the player collected this card already? */
export function isCollected(ref: CardRef): boolean {
  const key = cardRefKey(ref);
  return useGame.getState().collected.some((c) => c.key === key);
}

/**
 * Collect a scanned card: on the server for short-id cards (so it follows the
 * account to other devices), and on this device always. Returns the card, or
 * null when it does not exist. Your own card is shown but not collected.
 */
export async function collect(ref: CardRef): Promise<PublicCard | null> {
  const live = useGame.getState();
  const card = ref.kind === "id" ? await collectCard(live.token, ref.id) : decodeCard(ref.hash);
  if (card && !isOwnCard(ref)) live.addCollected([{ key: cardRefKey(ref), ref, card, at: Date.now() }]);
  return card;
}
