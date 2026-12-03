"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo } from "react";
import { FlipCard } from "@/components/FlipCard";
import { BackArrow, PixelButton } from "@/components/pixel-ui";
import { At, Stage } from "@/components/Stage";
import { toPublicCard } from "@/content/card";
import { BUTTON_H, MYCARD, PAGE_END } from "@/content/layout";
import { TYPES, isTypeCode } from "@/content/types";
import { useGame, useHydrated } from "@/store/game";

const M = MYCARD;

/**
 * My card, its own page after "create my card": the card with my QR for
 * others to scan (long-press it to save it as an image; tap it to see its
 * back, where my answers and paper title are), then scanning
 * someone else's QR, my card collection, and editing. "<<" returns to the
 * result.
 */
export default function MyCardPage() {
  const router = useRouter();
  const g = useGame();
  const hydrated = useHydrated();
  const type = g.typeCode && isTypeCode(g.typeCode) ? TYPES[g.typeCode] : null;
  const card = useMemo(() => (type ? toPublicCard(g.card, type.code) : null), [g.card, type]);

  useEffect(() => {
    if (!hydrated) return;
    if (!g.name) router.replace("/");
    else if (!type || !g.cardLink || !g.card.name.trim()) router.replace("/card");
  }, [hydrated, g.name, type, g.cardLink, g.card.name, router]);

  if (!hydrated || !type || !card || !g.cardLink) return null;
  const deep = type.accent.deep;
  const count = g.collected.length;
  /** The collection's "<<" comes back here. */
  const openCollection = () => {
    g.setCollectionFrom("card");
    router.push("/cards");
  };

  return (
    <Stage fit="page" height={M.hubButtons.ys[2] + BUTTON_H + PAGE_END} background={type.accent.pale}>
      <BackArrow label="Back to my result" onClick={() => router.push("/result")} />
      <At {...M.title} className="font-silk text-ink text-center text-[16px] leading-[1.5] tracking-[-0.2px] uppercase">
        my HCIrti card
      </At>
      {/* How cards change hands, said to a screen reader: the QR code and the camera picture tell the others. */}
      <p className="sr-only" data-exchange-how>
        To give someone your card, show them this screen: they scan the QR code on your card with “scan a friend&apos;s qr” in their game, or with their phone&apos;s camera. To get their card, use “scan a
        friend&apos;s qr” below.
      </p>
      {/* The card, and under it (M.hint, 20px) how to save it and that it turns over. */}
      <At x={M.card.x} y={M.card.y}>
        <FlipCard card={card} link={g.cardLink} savable />
      </At>

      <PixelButton x={M.hubButtons.x} y={M.hubButtons.ys[0]} color={deep} label="scan a friend's qr" onClick={() => router.push("/scan")} />
      <PixelButton x={M.hubButtons.x} y={M.hubButtons.ys[1]} color={deep} label={count ? `my card collection (${count})` : "my card collection"} onClick={() => openCollection()} />
      <PixelButton x={M.hubButtons.x} y={M.hubButtons.ys[2]} color={deep} label="edit my card" onClick={() => router.push("/card")} />
    </Stage>
  );
}
