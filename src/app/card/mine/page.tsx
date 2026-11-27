"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { MyCard } from "@/components/MyCard";
import { PixelButton } from "@/components/pixel-ui";
import { At, Stage } from "@/components/Stage";
import { toPublicCard } from "@/content/card";
import { MYCARD } from "@/content/layout";
import { TYPES, isTypeCode } from "@/content/types";
import { saveCardImage, shareOrCopy } from "@/lib/share";
import { useGame, useHydrated } from "@/store/game";

const M = MYCARD;

/** The finished card, right after "create my card": save it as an image, share its link, or edit it. */
export default function MyCardPage() {
  const router = useRouter();
  const g = useGame();
  const hydrated = useHydrated();
  const type = g.typeCode && isTypeCode(g.typeCode) ? TYPES[g.typeCode] : null;
  const card = useMemo(() => (type ? toPublicCard(g.card, type.code) : null), [g.card, type]);
  const cardRef = useRef<HTMLDivElement>(null);
  const [flashed, setFlashed] = useState<{ button: string; text: string } | null>(null);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => {
    if (!hydrated) return;
    if (!g.name) router.replace("/");
    else if (!type || !g.cardLink || !g.card.name.trim()) router.replace("/card");
  }, [hydrated, g.name, type, g.cardLink, g.card.name, router]);

  if (!hydrated || !type || !card || !g.cardLink) return null;
  const link = g.cardLink;

  function flash(button: string, text: string) {
    setFlashed({ button, text });
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setFlashed(null), 1600);
  }
  const label = (button: string, text: string) => (flashed?.button === button ? flashed.text : text);

  return (
    <Stage height={874} background={type.accent.pale}>
      <At {...M.title} className="font-silk text-ink text-center text-[16px] leading-[1.5] tracking-[-0.2px] uppercase">
        your HCIrti card is ready!
      </At>
      <At {...M.subtitle} className="font-vt323 text-center text-[12px] leading-[1.5] tracking-[-0.1px] text-[#8e8e8e]">
        Show the QR to new friends at CHI 2027
      </At>
      <At x={M.card.x} y={M.card.y}>
        <MyCard ref={cardRef} card={card} link={link} />
      </At>

      <PixelButton
        x={M.buttons.x}
        y={M.buttons.ys[0]}
        color={type.accent.deep}
        label={label("save", "save image")}
        onClick={async () => {
          if (!cardRef.current) return;
          flash("save", "saving...");
          const outcome = await saveCardImage(cardRef.current, `hcirti-card-${type.code.toLowerCase()}.png`);
          flash("save", outcome === "failed" ? "couldn't save" : outcome === "shared" ? "shared!" : "saved!");
        }}
      />
      <PixelButton
        x={M.buttons.x}
        y={M.buttons.ys[1]}
        color={type.accent.deep}
        label={label("share", "share card link")}
        onClick={async () => {
          const outcome = await shareOrCopy({ title: `${card.name}'s HCIrti card`, url: link });
          if (outcome !== "shared") flash("share", outcome === "copied" ? "link copied!" : "couldn't copy");
        }}
      />
      <PixelButton x={M.buttons.x} y={M.buttons.ys[2]} color={type.accent.deep} label="edit my card" onClick={() => router.push("/card")} />
    </Stage>
  );
}
