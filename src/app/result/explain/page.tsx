"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { BackArrow, PixelButton } from "@/components/pixel-ui";
import { At, Stage } from "@/components/Stage";
import { AXES, type Pole } from "@/content/axes";
import { AXIS_COLORS, MYCARD } from "@/content/layout";
import { fill, type ChoiceScreen } from "@/content/story";
import { TYPES, isTypeCode, type TypeDef } from "@/content/types";
import { QUESTIONS, computeResult, isComplete, scoreAxes, tally, weightOf } from "@/lib/scoring";
import { useGame, useHydrated } from "@/store/game";

/** Which axis a pole belongs to, and its label ("Tech", "Question", ...). */
function poleInfo(pole: Pole): { axis: number; label: string } {
  const axis = AXES.findIndex((a) => a.left.pole === pole || a.right.pole === pole);
  const def = AXES[axis];
  return { axis, label: def.left.pole === pole ? def.left.label : def.right.label };
}

/** The question as the player saw it: the narration, else the first speech bubble, on one line. */
function promptOf(q: ChoiceScreen, name: string): string {
  const text = q.caption ?? q.bubbles?.[0]?.text ?? "";
  return fill(text, name)
    .replace(/\s*\n\s*/g, " ")
    .trim();
}

/**
 * "Result Explanation", opened from screen 15: the votes per axis (with an
 * "i" button that explains the four axes), then every question in story order,
 * which poles each choice votes for, and which one the player picked. Not in
 * the Figma storyline; kept plain, in the type's colours like 15 and 16.
 */
/** Choice boxes: the type's soft colour lightened with white (the plain soft colour was heavy to read on). */
const CHOICE_TINT = 55;

export default function ResultExplainPage() {
  const router = useRouter();
  const g = useGame();
  const hydrated = useHydrated();
  const complete = isComplete(g.answers);
  const type = useMemo<TypeDef | null>(() => {
    if (!complete) return null;
    return g.typeCode && isTypeCode(g.typeCode) ? TYPES[g.typeCode] : computeResult(g.answers).type;
  }, [complete, g.typeCode, g.answers]);
  const scores = useMemo(() => scoreAxes(tally(g.answers)), [g.answers]);
  const [axesOpen, setAxesOpen] = useState(false);
  // Next 16 keeps this page alive while hidden: close the popup when the page is left.
  useEffect(() => () => setAxesOpen(false), []);

  useEffect(() => {
    if (!hydrated) return;
    if (!g.name) router.replace("/");
    else if (!complete) router.replace("/play");
  }, [hydrated, g.name, complete, router]);

  if (!hydrated || !type) return null;
  const { deep, soft, pale } = type.accent;

  return (
    <Stage fit="page" height="auto" background={pale}>
      <BackArrow label="Back to my result" onClick={() => router.push("/result")} />
      <At
        {...MYCARD.title}
        className="font-silk text-ink text-center text-[16px] leading-[1.5] tracking-[-0.2px] uppercase"
      >
        result explanation
      </At>
      <At
        {...MYCARD.subtitle}
        className="font-vt323 text-center text-[12px] leading-[1.5] tracking-[-0.1px] text-[#8e8e8e]"
      >
        How each of your answers counted
      </At>

      <div className="relative flex flex-col items-center gap-[16px] px-[16px] pt-[86px] pb-[40px]">
        {/* the votes behind the four letters */}
        <section
          className="pixel-chip relative w-full bg-white px-[16px] py-[12px]"
          aria-label="Votes per axis"
        >
          <InfoButton color={deep} onClick={() => setAxesOpen(true)} />
          <div
            className="font-press mb-[6px] text-center text-[24px] leading-[1.5]"
            style={{ color: deep }}
          >
            {type.code}
          </div>
          <ul className="flex flex-col gap-[4px]">
            {scores.map((s, i) => (
              <li
                key={s.axis.id}
                className="font-jersey25 text-ink-soft grid grid-cols-[1fr_auto_1fr] items-center gap-[10px] text-[18px] leading-[1.3]"
              >
                <Side
                  label={s.axis.left.label}
                  votes={s.left}
                  won={s.pole === s.axis.left.pole}
                  color={AXIS_COLORS[i]}
                  align="right"
                />
                <span className="font-silk text-[10px] text-[#8e8e8e]">vs</span>
                <Side
                  label={s.axis.right.label}
                  votes={s.right}
                  won={s.pole === s.axis.right.pole}
                  color={AXIS_COLORS[i]}
                  align="left"
                />
              </li>
            ))}
          </ul>
          <p className="font-vt323 mt-[8px] text-center text-[14px] leading-[1.2] text-[#8e8e8e]">
            Questions marked ×2 count twice.
          </p>
        </section>

        {QUESTIONS.map((q, n) => (
          <Question
            key={q.questionId}
            n={n + 1}
            q={q}
            name={g.name}
            picked={g.answers[q.questionId]}
            deep={deep}
            soft={soft}
          />
        ))}

        <div className="relative mt-[8px]" style={{ width: 270, height: 65 }}>
          <PixelButton
            x={0}
            y={0}
            color={deep}
            label="back to my result"
            onClick={() => router.push("/result")}
          />
        </div>
      </div>

      {axesOpen && <AxesPopup deep={deep} pale={pale} onClose={() => setAxesOpen(false)} />}
    </Stage>
  );
}

/** Pixel "i" in the summary card's top-right corner; opens the axis explanations. */
function InfoButton({ color, onClick }: { color: string; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-label="What the axes mean"
      onClick={onClick}
      className="absolute top-[8px] right-[8px] flex h-[40px] w-[40px] cursor-pointer items-center justify-center active:translate-y-[1px]"
    >
      <span
        className="pixel-chip font-press flex h-[28px] w-[28px] items-center justify-center pl-[2px] text-[14px] leading-none text-white"
        style={{ background: color }}
      >
        i
      </span>
    </button>
  );
}

/**
 * What each axis asks and what its two poles mean (`AXES`). Rendered into
 * <body> so it stays on screen wherever the page is scrolled; tap outside,
 * the ×, or press Escape to close.
 */
function AxesPopup({ deep, pale, onClose }: { deep: string; pale: string; onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-[16px]"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="The four axes"
        onClick={(e) => e.stopPropagation()}
        className="pixel-chip pop-in relative flex max-h-full w-full max-w-[370px] flex-col overflow-y-auto overscroll-contain px-[14px] pt-[6px] pb-[14px]"
        style={{ background: pale }}
      >
        <div className="mb-[4px] flex items-center justify-between">
          <h2 className="font-silk text-ink text-[16px] leading-[1.5] tracking-[-0.2px] uppercase">
            the four axes
          </h2>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="font-press -mr-[8px] flex h-[40px] w-[40px] cursor-pointer items-center justify-center text-[16px] leading-none"
            style={{ color: deep }}
          >
            x
          </button>
        </div>
        <div className="flex flex-col gap-[8px]">
          {AXES.map((a, i) => (
            <section key={a.id} className="pixel-chip bg-white px-[12px] pt-[8px] pb-[10px]">
              <p className="font-jersey25 text-ink mb-[2px] text-[17px] leading-[1.2] tracking-[-0.2px]">
                {a.question}
              </p>
              {[a.left, a.right].map((side) => (
                <p
                  key={side.pole}
                  className="font-jersey25 text-ink-soft mt-[4px] text-[15px] leading-[1.25] tracking-[-0.1px]"
                >
                  <span
                    className="font-silk text-ink mr-[6px] inline-block align-[1px] text-[10px] leading-none tracking-[-0.1px] uppercase"
                    style={{ background: AXIS_COLORS[i], padding: "3px 5px" }}
                  >
                    {side.label}
                  </span>
                  {side.description}
                </p>
              ))}
            </section>
          ))}
        </div>
      </div>
    </div>,
    document.body,
  );
}

function Side({
  label,
  votes,
  won,
  color,
  align,
}: {
  label: string;
  votes: number;
  won: boolean;
  color: string;
  align: "left" | "right";
}) {
  const count = (
    <span
      className="font-press inline-block w-[22px] text-center text-[14px]"
      style={{ color: won ? color : "#b8b8b8" }}
    >
      {votes}
    </span>
  );
  return (
    <span
      className={`flex items-center gap-[6px] ${align === "right" ? "justify-end" : "justify-start"}`}
      style={{ opacity: won ? 1 : 0.55 }}
    >
      {align === "left" && count}
      <span className={won ? "text-ink" : ""}>{label}</span>
      {align === "right" && count}
    </span>
  );
}

function Question({
  n,
  q,
  name,
  picked,
  deep,
  soft,
}: {
  n: number;
  q: ChoiceScreen;
  name: string;
  picked: string | undefined;
  deep: string;
  soft: string;
}) {
  const weight = weightOf(q.questionId);
  return (
    <section
      className="pixel-chip w-full bg-white px-[14px] pt-[12px] pb-[14px]"
      data-question={q.questionId}
    >
      <div className="mb-[6px] flex items-center gap-[8px]">
        <span
          className="font-silk text-[14px] leading-none text-white"
          style={{ background: deep, padding: "5px 8px" }}
        >
          Q{n}
        </span>
        {weight > 1 && (
          <span className="font-silk text-[12px] leading-none" style={{ color: deep }}>
            ×{weight}
          </span>
        )}
      </div>
      <p className="font-jersey25 text-ink mb-[10px] text-[18px] leading-[1.25] tracking-[-0.2px]">
        {promptOf(q, name)}
      </p>
      <ul className="flex flex-col gap-[6px]">
        {q.choices.map((c) => {
          const on = c.id === picked;
          // Every choice keeps the same fill; the pick only gets a border in the type colour
          // (an outer stepped shape in `deep` showing 3px around the inner one).
          return (
            <li
              key={c.id}
              aria-current={on ? "true" : undefined}
              className="pixel-chip p-[3px]"
              style={{ background: on ? deep : "transparent" }}
            >
              <div
                className="pixel-chip text-ink-soft flex flex-col gap-[6px] px-[12px] py-[8px]"
                style={{ background: `color-mix(in srgb, ${soft} ${CHOICE_TINT}%, #fff)` }}
              >
                <span className="font-jersey25 text-[17px] leading-[1.2] tracking-[-0.2px]">
                  {on && (
                    <span className="font-silk mr-[6px] text-[12px]" style={{ color: deep }}>
                      ✓ my pick
                    </span>
                  )}
                  {c.text.replace(/\s*\n\s*/g, " ")}
                </span>
                <span className="flex flex-wrap gap-[6px]">
                  {c.poles.map((p) => {
                    const { axis, label } = poleInfo(p);
                    return (
                      <span
                        key={p}
                        className="font-silk text-ink text-[10px] leading-none tracking-[-0.1px] uppercase"
                        style={{ background: AXIS_COLORS[axis], padding: "4px 6px" }}
                      >
                        {label}
                      </span>
                    );
                  })}
                </span>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
