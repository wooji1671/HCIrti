"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { MyCard } from "@/components/MyCard";
import { BackArrow, PixelButton } from "@/components/pixel-ui";
import { At, Stage } from "@/components/Stage";
import { toPublicCard } from "@/content/card";
import { BUTTON_H, MYCARD, PAGE_END } from "@/content/layout";
import { TYPES, isTypeCode } from "@/content/types";
import { cardImage } from "@/lib/share";
import { useGame, useHydrated } from "@/store/game";

const M = MYCARD;

/**
 * My card, its own page after "create my card": the card with my QR for
 * others to scan (long-press it to save it as an image), then scanning
 * someone else's QR, my card collection, and editing. "<<" returns to the
 * result.
 */
export default function MyCardPage() {
  const router = useRouter();
  const g = useGame();
  const hydrated = useHydrated();
  const type = g.typeCode && isTypeCode(g.typeCode) ? TYPES[g.typeCode] : null;
  const card = useMemo(() => (type ? toPublicCard(g.card, type.code) : null), [g.card, type]);
  const cardRef = useRef<HTMLDivElement>(null);
  const [image, setImage] = useState<{ src: string; for: string } | null>(null);
  const shown = card ? JSON.stringify([card, g.cardLink]) : "";

  useEffect(() => {
    if (!hydrated) return;
    if (!g.name) router.replace("/");
    else if (!type || !g.cardLink || !g.card.name.trim()) router.replace("/card");
  }, [hydrated, g.name, type, g.cardLink, g.card.name, router]);

  // The card as a real image on top of the live one, so a long-press saves it.
  useEffect(() => {
    if (!shown || !cardRef.current) return;
    let alive = true;
    const node = cardRef.current;
    void cardImage(node).then((src) => {
      if (alive && src) setImage({ src, for: shown });
    });
    return () => {
      alive = false;
    };
  }, [shown]);

  if (!hydrated || !type || !card || !g.cardLink) return null;
  const deep = type.accent.deep;
  const count = g.collected.length;

  return (
    <Stage fit="page" height={M.hubButtons.ys[2] + BUTTON_H + PAGE_END} background={type.accent.pale}>
      <BackArrow label="Back to my result" onClick={() => router.push("/result")} />
      <At {...M.title} className="font-silk text-ink text-center text-[16px] leading-[1.5] tracking-[-0.2px] uppercase">
        my HCIrti card
      </At>
      <At x={M.card.x} y={M.card.y}>
        <div className="relative">
          <MyCard ref={cardRef} card={card} link={g.cardLink} />
          {image?.for === shown && (
            // eslint-disable-next-line @next/next/no-img-element -- a data-URL snapshot, so long-press offers "Save image"
            <img
              src={image.src}
              alt={`${card.name}'s HCIrti card`}
              className="absolute inset-0 h-full w-full select-auto"
              style={{ WebkitTouchCallout: "default" } as React.CSSProperties}
              draggable
            />
          )}
        </div>
      </At>

      {/* Between the card and the buttons, 20px (the owner found the 12px line above the card too small). */}
      <At {...M.hint} className="font-vt323 text-center text-[20px] leading-[1.5] tracking-[-0.2px] text-[#8e8e8e]">
        Long-press your card to save it
      </At>

      <PixelButton x={M.hubButtons.x} y={M.hubButtons.ys[0]} color={deep} label="scan a friend's qr" onClick={() => router.push("/scan")} />
      <PixelButton x={M.hubButtons.x} y={M.hubButtons.ys[1]} color={deep} label={count ? `my card collection (${count})` : "my card collection"} onClick={() => router.push("/cards")} />
      <PixelButton x={M.hubButtons.x} y={M.hubButtons.ys[2]} color={deep} label="edit my card" onClick={() => router.push("/card")} />
    </Stage>
  );
}
