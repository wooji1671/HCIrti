"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo } from "react";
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
 * "Result Explanation", opened from screen 15: every question in story order,
 * which poles each choice votes for, and which one the player picked. Not in
 * the Figma storyline yet; kept plain, in the type's colours like 15 and 16.
 */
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

  useEffect(() => {
    if (!hydrated) return;
    if (!g.name) router.replace("/");
    else if (!complete) router.replace("/play");
  }, [hydrated, g.name, complete, router]);

  if (!hydrated || !type) return null;
  const { deep, soft, pale } = type.accent;

  return (
    <Stage height="auto" background={pale}>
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
          className="pixel-chip w-full bg-white px-[16px] py-[12px]"
          aria-label="Votes per axis"
        >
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
            Questions marked ×2 count twice, so every axis gets 5 votes.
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
    </Stage>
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
          return (
            <li
              key={c.id}
              aria-current={on ? "true" : undefined}
              className={`pixel-chip flex flex-col gap-[6px] px-[12px] py-[8px] ${on ? "text-white" : "text-ink-soft"}`}
              style={{ background: on ? deep : soft }}
            >
              <span className="font-jersey25 text-[17px] leading-[1.2] tracking-[-0.2px]">
                {on && <span className="font-silk mr-[6px] text-[12px]">✓ my pick</span>}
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
                      {weight > 1 ? ` +${weight}` : ""}
                    </span>
                  );
                })}
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
