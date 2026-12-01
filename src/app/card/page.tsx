"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { At, Stage } from "@/components/Stage";
import { COLLABORATION, LIMITS, PERSONALITY, cardLink, cardRefFromLink, toPublicCard } from "@/content/card";
import { CARD } from "@/content/layout";
import type { Accent } from "@/content/palette";
import { Tinted } from "@/components/pixel-ui";
import { TYPES, isTypeCode, type TypeDef } from "@/content/types";
import { computeResult, isComplete } from "@/lib/scoring";
import { saveCard } from "@/lib/sync";
import { useGame, useHydrated } from "@/store/game";

const C = CARD;
/** Frame 16 is white in Figma; a warm off-white keeps the character art from glaring. */
const CREAM = "#fffdfa";

/** Figma frame "16-card setting": fill in the shareable card. */
export default function CardSettingsPage() {
  const router = useRouter();
  const g = useGame();
  const hydrated = useHydrated();
  const complete = isComplete(g.answers);
  const type = useMemo<TypeDef | null>(() => {
    if (g.typeCode && isTypeCode(g.typeCode)) return TYPES[g.typeCode];
    return complete ? computeResult(g.answers).type : null;
  }, [g.typeCode, g.answers, complete]);
  const [note, setNote] = useState<string | null>(null);
  const [making, setMaking] = useState(false);
  // Next 16 keeps this page's state while it is hidden (React Activity), so the
  // "making..." flag from the last press must be cleared when the page is left,
  // or it is still set after "edit my card" brings the player back here.
  useEffect(() => () => setMaking(false), []);

  /**
   * Publish the card and open it with its QR code. The server keeps one short
   * id per account, so editing and re-creating never changes the QR. If the
   * save fails, an existing short link is kept rather than swapped for a
   * self-contained one.
   */
  async function createCard(code: string) {
    setMaking(true);
    const live = useGame.getState();
    const card = toPublicCard(live.card, code);
    const slug = await saveCard(live.token, card);
    const previous = live.cardLink ? cardRefFromLink(live.cardLink) : null;
    const link = slug ? cardLink(window.location.origin, card, slug) : previous?.kind === "id" ? live.cardLink : cardLink(window.location.origin, card, null);
    live.setCardLink(link);
    router.push("/card/mine");
  }

  useEffect(() => {
    if (!hydrated) return;
    if (!g.name) router.replace("/");
    else if (!type) router.replace("/play");
  }, [hydrated, g.name, type, router]);

  // Suggest the account name once per visit; clearing the field afterwards shows the example instead.
  const prefilled = useRef(false);
  useEffect(() => {
    if (!hydrated || prefilled.current) return;
    prefilled.current = true;
    if (!g.card.name && g.name) g.setCard({ name: g.name });
  }, [hydrated, g]);

  if (!hydrated || !type) return null;
  const card = g.card;
  const ready = card.name.trim().length > 0;

  /** Single choice per list: tapping the chosen chip again clears it. */
  function toggle(list: "personality" | "collaboration", word: string) {
    setNote(null);
    g.setCard({ [list]: card[list].includes(word) ? [] : [word] });
  }

  return (
    <Stage fit="page" height={C.h} background={CREAM} compactMute>
      <At {...C.title} className="font-silk text-ink text-center text-[16px] leading-[1.5] tracking-[-0.2px] uppercase">
        {g.name}&apos;s HCIrti type is...
      </At>
      <At {...C.code} className="font-press text-center text-[44px] leading-[1.5] tracking-[-0.5px]" style={{ color: type.accent.deep }}>
        {type.code}
      </At>
      <At {...C.name} className="font-silk text-ink text-center text-[16px] leading-[1.5] font-bold tracking-[-0.2px] uppercase">
        {type.name}
      </At>
      <Avatar type={type} />

      <PillInput y={C.pills.ys[0]} tint={type.accent.soft} label="name" placeholder="Jane Doe" value={card.name} maxLength={LIMITS.name} autoComplete="name" onChange={(name) => g.setCard({ name })} />
      <PillInput y={C.pills.ys[1]} tint={type.accent.soft} label="affiliation" placeholder="University HCI Lab" value={card.affiliation} maxLength={LIMITS.affiliation} autoComplete="organization" onChange={(affiliation) => g.setCard({ affiliation })} />
      <PillInput y={C.pills.ys[2]} tint={type.accent.soft} label="contact" placeholder="jane@university.edu" value={card.contact} maxLength={LIMITS.contact} autoComplete="email" inputMode="email" onChange={(contact) => g.setCard({ contact })} />
      <PillInput y={C.pills.ys[3]} tint={type.accent.soft} label="a little about me" placeholder="nice to meet you!" value={card.about} maxLength={LIMITS.about} onChange={(about) => g.setCard({ about })} />

      <SectionTitle {...C.personality.label}>my personality</SectionTitle>
      <Chips {...C.personality.chips} words={PERSONALITY} picked={card.personality} accent={type.accent} onToggle={(w) => toggle("personality", w)} />

      <SectionTitle {...C.collaboration.label}>my collaboration style</SectionTitle>
      <Chips {...C.collaboration.chips} words={COLLABORATION} picked={card.collaboration} accent={type.accent} onToggle={(w) => toggle("collaboration", w)} />

      <button
        type="button"
        disabled={!ready || making}
        onClick={() => void createCard(type.code)}
        className="absolute cursor-pointer transition-opacity active:translate-y-[2px] disabled:cursor-default disabled:opacity-40"
        style={{ left: C.button.x, top: C.button.y, width: C.button.w, height: C.button.h }}
      >
        <Tinted asset="button_270x65" color={type.accent.deep} />
        <span className="font-silk absolute inset-0 flex items-center justify-center text-[16px] tracking-[-0.2px] text-white uppercase">{making ? "making..." : "create my card"}</span>
      </button>
      {note && (
        <At x={0} y={C.note.y} w={402} className="font-jersey25 text-center text-[16px]" style={{ color: type.accent.deep }} aria-live="polite">
          {note}
        </At>
      )}
    </Stage>
  );
}

/** The player's character in the frame's 203×207 slot, same fixed scale rule as the result screen. */
function Avatar({ type }: { type: TypeDef }) {
  const box = C.avatar;
  const s = Math.min(C.avatarScale, (box.h - C.avatarInset + C.avatarRoom) / type.avatarSize.h);
  return (
    <At {...box} className="flex items-end justify-center overflow-visible" style={{ paddingBottom: C.avatarInset }}>
      <Image src={type.avatar} alt={type.name} width={type.avatarSize.w} height={type.avatarSize.h} className="smooth block max-w-none shrink-0" style={{ width: Math.round(type.avatarSize.w * s), height: Math.round(type.avatarSize.h * s) }} priority />
    </At>
  );
}

/** Pixel pill text field, typed by the player: a Silkscreen label on the left, the text to its right. */
function PillInput({ y, tint, label, placeholder, value, maxLength, onChange, ...rest }: { y: number; tint: string; label: string; placeholder: string; value: string; maxLength: number; onChange: (v: string) => void } & Pick<React.InputHTMLAttributes<HTMLInputElement>, "autoComplete" | "inputMode">) {
  return (
    <label className="absolute block cursor-text select-text" style={{ left: C.pills.x, top: y, width: C.pills.w, height: C.pills.h }}>
      <Tinted asset="pill_352x49" color={tint} />
      <span className="font-silk pointer-events-none absolute inset-y-0 left-5 flex items-center text-[12px] tracking-[-0.1px] whitespace-nowrap text-[#545454]/70 uppercase">
        {label}
      </span>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        maxLength={maxLength}
        className="font-jersey25 text-ink-soft absolute inset-y-0 right-5 bg-transparent text-right text-[18px] leading-[1.5] tracking-[-0.2px] outline-none placeholder:text-[#8e8e8e]"
        style={{ left: label.length * 9 + 28, width: `calc(100% - ${label.length * 9 + 48}px)` }}
        {...rest}
      />
    </label>
  );
}

function SectionTitle({ x, y, children }: { x: number; y: number; children: React.ReactNode }) {
  return (
    <At x={x} y={y} className="font-silk text-[16px] leading-[1.5] tracking-[-0.2px] whitespace-nowrap text-[#545454] uppercase">
      {children}
    </At>
  );
}

/**
 * Chips in three rows that scroll sideways together (swipe), so neither list
 * makes the page long. The strip bleeds to the frame edges; a fade on the
 * right hints that there is more.
 */
function Chips({ x, y, words, picked, accent, onToggle }: { x: number; y: number; words: readonly string[]; picked: string[]; accent: Accent; onToggle: (w: string) => void }) {
  const rows = Array.from({ length: C.chip.rows }, (_, r) => words.filter((_, i) => i % C.chip.rows === r));
  return (
    <div
      className="chip-strip absolute left-0 flex w-full flex-col overflow-x-auto overflow-y-hidden [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      style={{ top: y, gap: C.chip.gap, paddingLeft: x, paddingRight: x, overscrollBehaviorX: "contain" }}
    >
      {rows.map((row, r) => (
        <div key={r} className="flex w-max" style={{ gap: C.chip.gap }}>
          {row.map((w) => {
            const on = picked.includes(w);
            return (
              <button
                key={w}
                type="button"
                aria-pressed={on}
                onClick={() => onToggle(w)}
                className={`pixel-chip font-jersey25 cursor-pointer text-[18px] leading-none tracking-[-0.2px] whitespace-nowrap transition-colors active:translate-y-[1px] ${on ? "text-white" : "text-ink-soft"}`}
                style={{ height: C.chip.h, paddingLeft: C.chip.px, paddingRight: C.chip.px, backgroundColor: on ? accent.deep : accent.soft }}
              >
                {w}
              </button>
            );
          })}
        </div>
      ))}
    </div>
  );
}
