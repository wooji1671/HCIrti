"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { CARD_SIZE, MyCard } from "@/components/MyCard";
import { PixelButton } from "@/components/pixel-ui";
import { At, Stage } from "@/components/Stage";
import { cardLink, cardRefKey, cardRefPath } from "@/content/card";
import { COLLECTION, MYCARD } from "@/content/layout";
import { TYPES, isTypeCode } from "@/content/types";
import { fetchCollection } from "@/lib/sync";
import { useGame, useHydrated } from "@/store/game";

const CREAM = "#fffdfa";
const C = COLLECTION;

/** Cards collected by scanning other players' QR codes; tap one to see it full size. */
export default function CollectionPage() {
  const router = useRouter();
  const g = useGame();
  const hydrated = useHydrated();
  const type = g.typeCode && isTypeCode(g.typeCode) ? TYPES[g.typeCode] : null;
  const deep = type?.accent.deep ?? "#785ce2";

  useEffect(() => {
    if (hydrated && !g.name) router.replace("/");
  }, [hydrated, g.name, router]);

  // Cards collected on other devices with this account come from the server.
  useEffect(() => {
    if (!hydrated || !g.token) return;
    void fetchCollection(g.token).then((rows) =>
      useGame.getState().addCollected(rows.map((r) => ({ key: cardRefKey({ kind: "id", id: r.slug }), ref: { kind: "id", id: r.slug }, card: r.card, at: r.at }))),
    );
  }, [hydrated, g.token]);

  if (!hydrated) return null;
  const cards = g.collected;
  const tileW = Math.round(CARD_SIZE.w * C.scale);
  const tileH = Math.round(CARD_SIZE.h * C.scale);
  const rows = Math.ceil(cards.length / 2);
  const gridEnd = cards.length ? C.top + rows * (tileH + C.gapY) : C.top + 150;
  const height = Math.max(874, gridEnd + 2 * 75 + 40);
  const origin = typeof window === "undefined" ? "" : window.location.origin;

  return (
    <Stage height={height} background={type?.accent.pale ?? CREAM}>
      <At {...MYCARD.title} className="font-silk text-ink text-center text-[16px] leading-[1.5] tracking-[-0.2px] uppercase">
        my card collection
      </At>
      <At {...MYCARD.subtitle} className="font-vt323 text-center text-[12px] leading-[1.5] tracking-[-0.1px] text-[#8e8e8e]">
        {cards.length === 0 ? "No cards yet" : `${cards.length} ${cards.length === 1 ? "card" : "cards"} collected at CHI 2027`}
      </At>

      {cards.length === 0 && (
        <At x={40} y={C.top + 20} w={322} className="font-jersey25 text-ink-soft text-center text-[18px] leading-[1.5] tracking-[-0.2px]">
          Scan a friend&apos;s card QR to start your collection!
        </At>
      )}
      {cards.map((c, i) => (
        <button
          key={c.key}
          type="button"
          aria-label={`${c.card.name}'s card`}
          onClick={() => router.push(cardRefPath(c.ref))}
          className="absolute cursor-pointer overflow-hidden active:translate-y-[1px]"
          style={{ left: C.cols[i % 2], top: C.top + Math.floor(i / 2) * (tileH + C.gapY), width: tileW, height: tileH }}
        >
          <div style={{ width: CARD_SIZE.w, height: CARD_SIZE.h, transform: `scale(${C.scale})`, transformOrigin: "top left" }}>
            <MyCard card={c.card} link={c.ref.kind === "id" ? cardLink(origin, c.card, c.ref.id) : `${origin}/c#${c.ref.hash}`} />
          </div>
        </button>
      ))}

      <PixelButton x={66} y={gridEnd + 10} color={deep} label="scan a friend's qr" onClick={() => router.push("/scan")} />
      <PixelButton x={66} y={gridEnd + 85} color={deep} label="back to my card" onClick={() => router.push(g.cardLink ? "/card/mine" : "/card")} />
    </Stage>
  );
}
