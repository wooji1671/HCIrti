"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { MyCard } from "@/components/MyCard";
import { PixelButton } from "@/components/pixel-ui";
import { At, Stage } from "@/components/Stage";
import { cardRefFromLink, cardRefKey, decodeCard, type CardRef, type PublicCard } from "@/content/card";
import { MYCARD } from "@/content/layout";
import { TYPES, isTypeCode } from "@/content/types";
import { collect, isOwnCard } from "@/lib/collect";
import { isComplete } from "@/lib/scoring";
import { fetchCard } from "@/lib/sync";
import { useGame, useHydrated } from "@/store/game";

const M = MYCARD;
const CREAM = "#fffdfa";
/** How far the card and buttons move up when the heading is hidden (card from y86 to y40). */
const PLAIN_SHIFT = 46;

/**
 * What a card's QR code opens: /c?id=<short id> (published on the server) or
 * /c#<card> (the card carried in the link itself). Anyone can open it; no login.
 * A signed-in player can add it to their collection; "what's my type?" opens
 * their own result if they have played on this device, else the test.
 */
export default function SharedCardPage() {
  const router = useRouter();
  const g = useGame();
  const hydrated = useHydrated();
  // What the link points at. Read in an effect: on an in-app navigation (from the
  // scanner) Next updates the address only after this page's first render.
  const [view, setView] = useState<{ state: "loading" | "ok" | "missing"; ref: CardRef | null; card: PublicCard | null; fromScan: boolean }>({
    state: "loading",
    ref: null,
    card: null,
    fromScan: false,
  });
  const { state, ref, card, fromScan } = view;
  const collected = !!ref && g.collected.some((c) => c.key === cardRefKey(ref));
  /** Added with the button during this visit: keep its "in my collection ✓" as the confirmation. */
  const [added, setAdded] = useState(false);

  useEffect(() => {
    let alive = true;
    const r = cardRefFromLink(window.location.href);
    const scan = new URLSearchParams(window.location.search).get("from") === "scan";
    const found = r?.kind === "id" ? fetchCard(r.id) : Promise.resolve(r?.kind === "hash" ? decodeCard(r.hash) : null);
    void found.then((c) => {
      if (alive) setView({ state: c ? "ok" : "missing", ref: r, card: c, fromScan: scan });
    });
    return () => {
      alive = false;
      // Hidden pages keep their state (Next 16 / React Activity); the next visit
      // may be another card, so show "loading" rather than the previous one.
      setView((v) => ({ ...v, state: "loading", card: null }));
      setAdded(false);
    };
  }, []);

  const type = card && isTypeCode(card.type) ? TYPES[card.type] : null;
  const deep = type?.accent.deep ?? "#785ce2";
  const signedIn = hydrated && !!g.name;
  const own = !!ref && hydrated && isOwnCard(ref);
  // A card opened from my collection: just the card, no greeting and no "in my collection ✓".
  const plain = state === "ok" && collected && !fromScan && !added;
  const canCollect = signedIn && !own && state === "ok" && !plain;
  /** Without the heading everything moves up into its place. */
  const dy = plain ? -PLAIN_SHIFT : 0;
  // My own result if I played on this device, otherwise the start of the test.
  const myType = () => router.push(signedIn && isComplete(g.answers) ? "/result" : "/");

  const subtitle =
    state === "loading"
      ? "Loading..."
      : state === "missing"
        ? "This link has no card on it (anymore)."
        : fromScan && collected
          ? `Added ${card?.name}'s card to your collection!`
          : own
            ? "This is your card"
            : `${card?.name} shared their HCIrti card`;

  return (
    <Stage height={874} background={type?.accent.pale ?? CREAM}>
      {!plain && (
        <>
          <At {...M.title} className="font-silk text-ink text-center text-[16px] leading-[1.5] tracking-[-0.2px] uppercase">
            {state === "missing" ? "card not found" : "nice to meet you!"}
          </At>
          <At {...M.subtitle} className="font-vt323 text-center text-[12px] leading-[1.5] tracking-[-0.1px] text-[#8e8e8e]">
            {subtitle}
          </At>
        </>
      )}
      {card && (
        <At x={M.card.x} y={M.card.y + dy}>
          <MyCard card={card} link={typeof window === "undefined" ? null : window.location.href.replace(/[?&]from=scan/, "")} />
        </At>
      )}
      {state !== "loading" && (
        <>
          {canCollect && (
            <PixelButton
              x={M.buttons.x}
              y={M.buttons.ys[0] + dy}
              color={deep}
              label={collected ? "in my collection ✓" : "add to my collection"}
              onClick={async () => {
                if (collected) return router.push("/cards");
                if (ref) {
                  setAdded(true);
                  await collect(ref);
                }
              }}
            />
          )}
          {signedIn && (collected || own) && (
            <PixelButton x={M.buttons.x} y={M.buttons.ys[canCollect ? 1 : 0] + dy} color={deep} label="my card collection" onClick={() => router.push("/cards")} />
          )}
          <PixelButton
            x={M.buttons.x}
            y={M.buttons.ys[(canCollect ? 1 : 0) + (signedIn && (collected || own) ? 1 : 0)] + dy}
            color={deep}
            label="what's my HCIrti type?"
            onClick={myType}
          />
        </>
      )}
    </Stage>
  );
}
