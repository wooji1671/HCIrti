"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { At, Stage } from "@/components/Stage";
import { COLLABORATION, LIMITS, PERSONALITY } from "@/content/card";
import { CARD } from "@/content/layout";
import type { Accent } from "@/content/palette";
import { Tinted } from "@/components/pixel-ui";
import { TYPES, isTypeCode, type TypeDef } from "@/content/types";
import { computeResult, isComplete } from "@/lib/scoring";
import { useGame, useHydrated } from "@/store/game";

const C = CARD;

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
    <Stage height="auto" background="#fef4ff">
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

      {/* Everything below the avatar flows; the Stage measures its height. */}
      <div className="absolute left-0 flex w-full flex-col" style={{ top: C.form.y, paddingLeft: C.form.x, paddingRight: C.form.x, paddingBottom: C.button.gapBelow }}>
        <div className="flex flex-col" style={{ gap: C.pill.gap }}>
          <PillInput tint={type.accent.soft} label="name" placeholder="Jane Doe" value={card.name} maxLength={LIMITS.name} autoComplete="name" onChange={(name) => g.setCard({ name })} />
          <PillInput tint={type.accent.soft} label="contact" placeholder="jane@university.edu" value={card.contact} maxLength={LIMITS.contact} autoComplete="email" inputMode="email" onChange={(contact) => g.setCard({ contact })} />
          <PillInput tint={type.accent.soft} label="a little about me" placeholder="nice to meet you!" value={card.about} maxLength={LIMITS.about} onChange={(about) => g.setCard({ about })} />
        </div>

        <Section title="my personality" hint="How would you describe yourself?" />
        <Chips words={PERSONALITY} picked={card.personality} accent={type.accent} onToggle={(w) => toggle("personality", w)} />

        <Section title="my collaboration style" hint="Me, when working with others" />
        <Chips words={COLLABORATION} picked={card.collaboration} accent={type.accent} onToggle={(w) => toggle("collaboration", w)} />

        <button
          type="button"
          disabled={!ready}
          onClick={() => setNote("Your card is coming soon!")}
          className="relative cursor-pointer self-center transition-opacity active:translate-y-[2px] disabled:cursor-default disabled:opacity-40"
          style={{ width: C.button.w, height: C.button.h, marginTop: C.button.gapAbove }}
        >
          <Tinted asset="button_270x65" color={type.accent.deep} />
          <span className="font-silk absolute inset-0 flex items-center justify-center text-[16px] tracking-[-0.2px] text-white uppercase">create my card</span>
        </button>
        <p className="font-jersey25 mt-2 h-6 text-center text-[16px]" style={{ color: type.accent.deep }} aria-live="polite">
          {note}
        </p>
      </div>
    </Stage>
  );
}

/** The player's character in the frame's 203×207 slot, same fixed scale rule as the result screen. */
function Avatar({ type }: { type: TypeDef }) {
  const box = C.avatar;
  const s = Math.min(C.avatarScale, (box.h - C.avatarInset + C.avatarRoom) / type.avatarSize.h);
  return (
    <At {...box} className="flex items-end justify-center overflow-visible" style={{ paddingBottom: C.avatarInset }}>
      <Image src={type.avatar} alt={type.name} width={type.avatarSize.w} height={type.avatarSize.h} className="pixel block max-w-none shrink-0" style={{ width: Math.round(type.avatarSize.w * s), height: Math.round(type.avatarSize.h * s) }} priority />
    </At>
  );
}

/** Pixel pill text field, typed by the player: a Silkscreen label on the left, the text to its right. */
function PillInput({ tint, label, placeholder, value, maxLength, onChange, ...rest }: { tint: string; label: string; placeholder: string; value: string; maxLength: number; onChange: (v: string) => void } & Pick<React.InputHTMLAttributes<HTMLInputElement>, "autoComplete" | "inputMode">) {
  return (
    <label className="relative block w-full cursor-text select-text" style={{ height: C.pill.h }}>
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

function Section({ title, hint }: { title: string; hint: string }) {
  return (
    <div style={{ marginTop: C.section.gapAbove, marginBottom: C.section.gapBelow }}>
      <h2 className="font-silk text-[16px] leading-[1.5] tracking-[-0.2px] text-[#545454] uppercase">{title}</h2>
      <p className="font-vt323 text-[12px] leading-[1.5] tracking-[-0.1px] text-[#8e8e8e]">{hint}</p>
    </div>
  );
}

/**
 * Chips in three rows that scroll sideways together (swipe), so neither list
 * makes the page long. The strip bleeds to the frame edges; a fade on the
 * right hints that there is more.
 */
function Chips({ words, picked, accent, onToggle }: { words: readonly string[]; picked: string[]; accent: Accent; onToggle: (w: string) => void }) {
  const rows = Array.from({ length: C.chip.rows }, (_, r) => words.filter((_, i) => i % C.chip.rows === r));
  return (
    <div
      className="chip-strip flex flex-col overflow-x-auto overflow-y-hidden [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      style={{ gap: C.chip.gap, marginLeft: -C.form.x, marginRight: -C.form.x, paddingLeft: C.form.x, paddingRight: C.form.x, overscrollBehaviorX: "contain" }}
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
