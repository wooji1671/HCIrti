"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { MyCard } from "@/components/MyCard";
import { PixelButton } from "@/components/pixel-ui";
import { At, Stage } from "@/components/Stage";
import { decodeCard, type PublicCard } from "@/content/card";
import { MYCARD } from "@/content/layout";
import { TYPES, isTypeCode } from "@/content/types";
import { fetchCard } from "@/lib/sync";

const M = MYCARD;
const CREAM = "#fffdfa";

/**
 * What a card's QR code opens: /c?id=<short id> (published on the server) or
 * /c#<card> (the card carried in the link itself). Anyone can open it; no login.
 */
export default function SharedCardPage() {
  const router = useRouter();
  const [card, setCard] = useState<PublicCard | null>(null);
  const [state, setState] = useState<"loading" | "ok" | "missing">("loading");

  useEffect(() => {
    let alive = true;
    const id = new URLSearchParams(window.location.search).get("id");
    const hash = window.location.hash.slice(1);
    const found = id ? fetchCard(id) : Promise.resolve(hash ? decodeCard(hash) : null);
    void found.then((c) => {
      if (!alive) return;
      setCard(c);
      setState(c ? "ok" : "missing");
    });
    return () => {
      alive = false;
    };
  }, []);

  const type = card && isTypeCode(card.type) ? TYPES[card.type] : null;
  const deep = type?.accent.deep ?? "#785ce2";

  return (
    <Stage height={874} background={type?.accent.pale ?? CREAM}>
      <At {...M.title} className="font-silk text-ink text-center text-[16px] leading-[1.5] tracking-[-0.2px] uppercase">
        {state === "missing" ? "card not found" : "nice to meet you!"}
      </At>
      <At {...M.subtitle} className="font-vt323 text-center text-[12px] leading-[1.5] tracking-[-0.1px] text-[#8e8e8e]">
        {state === "ok" && card ? `${card.name} shared their HCIrti card` : state === "loading" ? "Loading..." : "This link has no card on it (anymore)."}
      </At>
      {card && (
        <At x={M.card.x} y={M.card.y}>
          <MyCard card={card} link={typeof window === "undefined" ? null : window.location.href} />
        </At>
      )}
      {state !== "loading" && (
        <>
          <PixelButton x={M.buttons.x} y={M.buttons.ys[0]} color={deep} label="what's my HCIrti type?" onClick={() => router.push("/")} />
          <At x={0} y={M.buttons.ys[0] + 72} w={402} className="font-vt323 text-center text-[12px] leading-[1.5] tracking-[-0.1px] text-[#8e8e8e]">
            Play the CHI 2027 HCIrti test and make your own card
          </At>
        </>
      )}
    </Stage>
  );
}
