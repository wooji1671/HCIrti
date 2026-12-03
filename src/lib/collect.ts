"use client";

import { cardLink, cardRefFromLink, cardRefKey, decodeCard, settingsFromCard, type CardRef, type PublicCard } from "@/content/card";
import { collectCard, fetchMyCard } from "@/lib/sync";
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

/**
 * My card as the server has it, on this device: its settings and the link its
 * QR opens. The card is published on the account, so it must show on every
 * device the player logs in on, not only on the one that made it.
 */
export function adoptServerCard(mine: { slug: string; card: PublicCard }): void {
  const live = useGame.getState();
  live.setCard(settingsFromCard(mine.card));
  live.setCardLink(cardLink(window.location.origin, mine.card, mine.slug));
}

/**
 * A device that shows no card of mine asks the server whether the account has
 * one (made on another device since the last login) and shows it. A card this
 * device already has is left alone here: its settings may be half-edited.
 * Logging in is what brings the server's newest card (the start screen).
 */
export async function findMyCard(): Promise<void> {
  const before = useGame.getState();
  if (!before.token || before.cardLink) return;
  const mine = await fetchMyCard(before.token);
  const live = useGame.getState();
  if (mine && live.token === before.token && !live.cardLink) adoptServerCard(mine);
}

