"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { FlipCard } from "@/components/FlipCard";
import { PixelButton } from "@/components/pixel-ui";
import { At, Stage } from "@/components/Stage";
import { cardRefFromLink, cardRefKey, decodeCard, hasBack, type CardRef, type PublicCard } from "@/content/card";
import { BUTTON_H, MYCARD, PAGE_END } from "@/content/layout";
import { TYPES, isTypeCode } from "@/content/types";
import { collect, isCollected, isOwnCard } from "@/lib/collect";
import { isComplete } from "@/lib/scoring";
import { fetchCard } from "@/lib/sync";
import { useGame, useHydrated } from "@/store/game";

const M = MYCARD;
const CREAM = "#fffdfa";
/** How far the card and buttons move up when there is no line above the card (card from y86 to y40). */
const PLAIN_SHIFT = 46;
/** The line above the card ("saved to my collection ✓"), centred between the top and the card. */
const LINE_Y = 38;

/**
 * What a card's QR code opens: /c?id=<short id> (published on the server) or
 * /c#<card> (the card carried in the link itself). Anyone can open it; no login.
 *
 * Opening someone's card saves it: scanning means wanting to keep it, so there
 * is no "add" button. A signed-in player who opens a card they do not have yet
 * (in-app scanner or the phone's camera) gets it in their collection and sees
 * "saved to my collection". A card opened from the collection shows just the
 * card. Buttons: my card collection, back to result; a visitor who has not
 * played gets "what's my HCIrti type?" instead.
 *
 * A card with "2 truths and a lie" or a paper title has them on its back: it
 * turns over when tapped (<FlipCard>), and the buttons start lower, under the
 * line that says so (the places /card/mine has them).
 */
export default function SharedCardPage() {
  const router = useRouter();
  const g = useGame();
  const hydrated = useHydrated();
  // What the link points at. Read in an effect: on an in-app navigation (from the
  // scanner) Next updates the address only after this page's first render.
  const [view, setView] = useState<{ state: "loading" | "ok" | "missing"; ref: CardRef | null; card: PublicCard | null; saved: boolean }>({
    state: "loading",
    ref: null,
    card: null,
    saved: false,
  });
  const { state, ref, card, saved } = view;

  useEffect(() => {
    let alive = true;
    const r = cardRefFromLink(window.location.href);
    const scan = new URLSearchParams(window.location.search).get("from") === "scan";
    const found = r?.kind === "id" ? fetchCard(r.id) : Promise.resolve(r?.kind === "hash" ? decodeCard(r.hash) : null);
    void found.then(async (c) => {
      if (!alive) return;
      // The scanner has saved it already; a card opened another way (phone camera, a link) is saved here.
      let justSaved = scan && !!r && isCollected(r);
      if (c && r && !scan && useGame.getState().name && !isOwnCard(r) && !isCollected(r)) {
        await collect(r);
        justSaved = isCollected(r);
      }
      if (alive) setView({ state: c ? "ok" : "missing", ref: r, card: c, saved: justSaved });
    });
    return () => {
      alive = false;
      // Hidden pages keep their state (Next 16 / React Activity); the next visit
      // may be another card, so show "loading" rather than the previous one.
      setView((v) => ({ ...v, state: "loading", card: null, saved: false }));
    };
  }, []);

  const type = card && isTypeCode(card.type) ? TYPES[card.type] : null;
  const deep = type?.accent.deep ?? "#785ce2";
  const signedIn = hydrated && !!g.name;
  const own = !!ref && hydrated && isOwnCard(ref);
  /** A friend's card in my collection is shown without its QR (the owner's call: it is already saved). */
  const inCollection = !!ref && g.collected.some((c) => c.key === cardRefKey(ref));
  const played = signedIn && isComplete(g.answers);

  /** The one line above the card, if any. */
  const line =
    state === "loading" ? "Loading..." : state === "missing" ? "card not found" : own ? "this is your card" : saved ? "saved to my collection ✓" : null;
  /** Without a line everything moves up into its place. */
  const dy = line ? 0 : -PLAIN_SHIFT;
  const buttons: { label: string; go: string }[] = [];
  if (signedIn) buttons.push({ label: "my card collection", go: "/cards" });
  // My own result if I played on this device, otherwise the start of the test.
  buttons.push(played ? { label: "back to result", go: "/result" } : { label: "what's my HCIrti type?", go: "/" });
  /** Under a card with a back there is the "tap to flip" line (M.hint), and the buttons start below it. */
  const ys = card && hasBack(card) ? M.hubButtons.ys : M.buttons.ys;

  return (
    // The sound button in the very corner: without a line above it the card starts at y40, under the usual place.
    <Stage fit="page" height={ys[buttons.length - 1] + dy + BUTTON_H + PAGE_END} background={type?.accent.pale ?? CREAM} compactMute>
      {line && (
        <At x={0} y={LINE_Y} w={402} role="status" className="font-silk text-center text-[16px] leading-[1.5] tracking-[-0.2px] uppercase" style={{ color: saved && state === "ok" && !own ? deep : "#1e1e1e" }}>
          {line}
        </At>
      )}
      {state === "missing" && (
        <At {...M.subtitle} y={LINE_Y + 26} className="font-vt323 text-center text-[12px] leading-[1.5] tracking-[-0.1px] text-[#8e8e8e]">
          This link has no card on it (anymore).
        </At>
      )}
      {card && (
        <At x={M.card.x} y={M.card.y + dy}>
          <FlipCard card={card} link={typeof window === "undefined" ? null : window.location.href.replace(/[?&]from=scan/, "")} qr={!inCollection} />
        </At>
      )}
      {state !== "loading" &&
        buttons.map((b, i) => <PixelButton key={b.label} x={M.buttons.x} y={ys[i] + dy} color={deep} label={b.label} onClick={() => router.push(b.go)} />)}
    </Stage>
  );
}
