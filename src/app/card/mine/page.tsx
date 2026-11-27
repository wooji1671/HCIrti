"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { MyCard } from "@/components/MyCard";
import { PixelButton } from "@/components/pixel-ui";
import { At, Stage } from "@/components/Stage";
import { toPublicCard } from "@/content/card";
import { MYCARD } from "@/content/layout";
import { TYPES, isTypeCode } from "@/content/types";
import { saveCardImage } from "@/lib/share";
import { useGame, useHydrated } from "@/store/game";

const M = MYCARD;

/**
 * My card, its own page after "create my card": the card with my QR for
 * others to scan, then scanning someone else's QR, my card collection, saving
 * the card as an image, and editing it.
 */
export default function MyCardPage() {
  const router = useRouter();
  const g = useGame();
  const hydrated = useHydrated();
  const type = g.typeCode && isTypeCode(g.typeCode) ? TYPES[g.typeCode] : null;
  const card = useMemo(() => (type ? toPublicCard(g.card, type.code) : null), [g.card, type]);
  const cardRef = useRef<HTMLDivElement>(null);
  const [flashed, setFlashed] = useState<string | null>(null);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => {
    if (!hydrated) return;
    if (!g.name) router.replace("/");
    else if (!type || !g.cardLink || !g.card.name.trim()) router.replace("/card");
  }, [hydrated, g.name, type, g.cardLink, g.card.name, router]);

  if (!hydrated || !type || !card || !g.cardLink) return null;
  const deep = type.accent.deep;
  const count = g.collected.length;

  function flash(text: string) {
    setFlashed(text);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setFlashed(null), 1600);
  }

  return (
    <Stage height={874} background={type.accent.pale}>
      <At {...M.title} className="font-silk text-ink text-center text-[16px] leading-[1.5] tracking-[-0.2px] uppercase">
        my HCIrti card
      </At>
      <At {...M.subtitle} className="font-vt323 text-center text-[12px] leading-[1.5] tracking-[-0.1px] text-[#8e8e8e]">
        Let new friends scan your QR, and scan theirs
      </At>
      <At x={M.card.x} y={M.card.y}>
        <MyCard ref={cardRef} card={card} link={g.cardLink} />
      </At>

      <PixelButton x={M.buttons.x} y={M.buttons.ys[0]} color={deep} label="scan a friend's qr" onClick={() => router.push("/scan")} />
      <PixelButton x={M.buttons.x} y={M.buttons.ys[1]} color={deep} label={count ? `my card collection (${count})` : "my card collection"} onClick={() => router.push("/cards")} />
      <PixelButton
        x={M.buttons.x}
        y={M.buttons.ys[2]}
        color={deep}
        label={flashed ?? "save image"}
        onClick={async () => {
          if (!cardRef.current) return;
          flash("saving...");
          const outcome = await saveCardImage(cardRef.current, `hcirti-card-${type.code.toLowerCase()}.png`);
          flash(outcome === "failed" ? "couldn't save" : outcome === "shared" ? "shared!" : "saved!");
        }}
      />
      <PixelButton x={M.buttons.x} y={M.buttons.ys[3]} color={deep} label="edit my card" onClick={() => router.push("/card")} />
    </Stage>
  );
}
