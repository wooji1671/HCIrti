"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { BackArrow, PixelButton } from "@/components/pixel-ui";
import { At, Stage } from "@/components/Stage";
import { AXES, type AxisDef } from "@/content/axes";
import { EXPLAINERS } from "@/content/explain";
import { AXIS_COLORS, AXIS_EMPTY, AXIS_TEXT, EXPLAIN, MYCARD } from "@/content/layout";
import { fill, type ChoiceScreen } from "@/content/story";
import { TYPES, isTypeCode, type TypeDef } from "@/content/types";
import { type AxisScore, computeResult, isComplete, poleOn, questionsOn, scoreAxes, tally, weightOf } from "@/lib/scoring";
import { useGame, useHydrated } from "@/store/game";

/** The question as the player saw it: the narration, else the first speech bubble, on one line. */
function promptOf(q: ChoiceScreen, name: string): string {
  const text = q.caption ?? q.bubbles?.[0]?.text ?? "";
  return fill(text, name)
    .replace(/\s*\n\s*/g, " ")
    .trim();
}

const GREY = "#8e8e8e";
/** A drag of the mouse this long (frame pixels) turns to the next card; a shorter one falls back. */
const DRAG_TURN = 40;

/**
 * "Result Explanation", opened from screen 15: how the answers became the four
 * letters, one axis at a time. On top a strip of four cards that is swiped
 * sideways (what the axis is about, in the words and pictures of the Figma
 * section "결과 설명", and the votes of its two poles); under it the questions
 * that voted on the axis whose card is shown, each choice with the pole it
 * votes for and the player's pick outlined. A question that votes on two axes
 * is under both. In the type's colours like 15 and 16; the layout is the
 * owner's sketch (`EXPLAIN` in content/layout.ts).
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
  /** The axis whose card is in the middle of the strip. */
  const [active, setActive] = useState(0);
  const strip = useRef<HTMLDivElement>(null);
  const drag = useRef<{ id: number; x: number; left: number; from: number } | null>(null);

  // Next 16 keeps this page alive while hidden, and a hidden strip may lose its place: it starts from the first card each time.
  useEffect(() => {
    strip.current?.scrollTo({ left: 0 });
    return () => setActive(0);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    if (!g.name) router.replace("/");
    else if (!complete) router.replace("/play");
  }, [hydrated, g.name, complete, router]);

  if (!hydrated || !type) return null;
  const { deep, pale } = type.accent;
  const axis = AXES[active];

  /** Where the strip is scrolled to when card `i` is in the middle. */
  const leftOf = (el: HTMLElement, i: number) => ((el.scrollWidth - el.clientWidth) * i) / (AXES.length - 1);
  const show = (i: number) => {
    const el = strip.current;
    if (!el) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollTo({ left: leftOf(el, Math.max(0, Math.min(AXES.length - 1, i))), behavior: calm ? "auto" : "smooth" });
  };
  const onScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const el = e.currentTarget;
    const end = el.scrollWidth - el.clientWidth;
    if (end > 0) setActive(Math.round((el.scrollLeft / end) * (AXES.length - 1)));
  };

  // The arrow keys turn the cards, from a dot that has the focus (by themselves they would nudge the strip, which then snaps back).
  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    show(active + (e.key === "ArrowRight" ? 1 : -1));
  };

  // A finger swipes the strip as it scrolls anything. A mouse cannot, so it drags the strip:
  // snapping is let go while it does, and comes back once the strip has come to rest on a card.
  /** Frame pixels per screen pixel (the stage is scaled). */
  const perPixel = (el: HTMLElement) => el.offsetWidth / el.getBoundingClientRect().width;
  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse" || e.button !== 0 || (e.target as HTMLElement).closest("button")) return;
    const el = e.currentTarget;
    drag.current = { id: e.pointerId, x: e.clientX, left: el.scrollLeft, from: active };
    el.setPointerCapture(e.pointerId);
    el.style.scrollSnapType = "none";
  };
  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    e.currentTarget.scrollLeft = d.left + (d.x - e.clientX) * perPixel(e.currentTarget);
  };
  const onPointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    const el = e.currentTarget;
    const moved = (d.x - e.clientX) * perPixel(el);
    const snapAgain = () => {
      if (!drag.current) el.style.scrollSnapType = "";
    };
    el.addEventListener("scrollend", snapAgain, { once: true });
    window.setTimeout(snapAgain, 700); // browsers without "scrollend", and a drag that ends where it began
    show(d.from + (Math.abs(moved) > DRAG_TURN ? Math.sign(moved) : 0));
  };

  return (
    <Stage fit="page" height="auto" background={pale}>
      <BackArrow label="Back to my result" onClick={() => router.push("/result")} />
      <At {...MYCARD.title} className="font-silk text-ink text-center text-[16px] leading-[1.5] tracking-[-0.2px] uppercase">
        result explanation
      </At>

      <div className="relative flex flex-col" style={{ paddingTop: EXPLAIN.top, paddingBottom: 40 }}>
        <div
          ref={strip}
          role="group"
          aria-roledescription="carousel"
          aria-label="The four axes"
          onScroll={onScroll}
          onKeyDown={onKeyDown}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerEnd}
          onPointerCancel={onPointerEnd}
          className="flex w-full cursor-grab snap-x snap-mandatory overflow-x-auto overflow-y-hidden overscroll-x-contain [scrollbar-width:none] active:cursor-grabbing [&::-webkit-scrollbar]:hidden"
        >
          {scores.map((score, i) => (
            <AxisCard key={score.axis.id} score={score} index={i} shown={i === active} onShow={show} />
          ))}
        </div>

        {/* keyed by the axis: the list of another card fades in rather than changing under the eye */}
        <div
          key={axis.id}
          role="region"
          aria-label={`Questions for ${EXPLAINERS[axis.id].title}`}
          className="swap-in flex flex-col"
          style={{ gap: EXPLAIN.gap, marginTop: EXPLAIN.gap, paddingInline: EXPLAIN.side }}
        >
          {questionsOn(axis).map(({ n, q }) => (
            <Question key={q.questionId} n={n} q={q} axis={axis} name={g.name} picked={g.answers[q.questionId]} deep={deep} tag={AXIS_COLORS[active]} />
          ))}
        </div>

        <div className="relative mx-auto mt-[36px]" style={{ width: 270, height: 65 }}>
          <PixelButton x={0} y={0} color={deep} label="back to my result" onClick={() => router.push("/result")} />
        </div>
      </div>
    </Stage>
  );
}

/**
 * One axis's card, a whole frame wide in the strip so that the next one is out
 * of sight until it is swiped in: the title, the votes of the two poles around
 * a "vs" on the card's middle (the winner in ink, its count in the axis's
 * colour), the description beside the picture, and the four dots. The picture
 * stands on the description's last line, the same place in all four cards.
 */
function AxisCard({ score, index, shown, onShow }: { score: AxisScore; index: number; shown: boolean; onShow: (i: number) => void }) {
  const { axis } = score;
  const { title, lines, picture } = EXPLAINERS[axis.id];
  const color = AXIS_TEXT[index];
  return (
    <div
      role="group"
      aria-roledescription="slide"
      aria-label={`${index + 1} of ${AXES.length}: ${title}`}
      data-axis={axis.id}
      className="w-full shrink-0 snap-center"
      style={{ paddingInline: EXPLAIN.side }}
    >
      <article className="pixel-chip bg-white pt-[16px] pb-[8px]" style={{ paddingInline: EXPLAIN.inset }}>
        <h2 className="font-jersey25 text-center text-[24px] leading-[1.2] tracking-[-0.2px]" style={{ color }}>
          {title}
        </h2>
        <div className="font-jersey25 mt-[8px] grid grid-cols-[1fr_auto_1fr] items-center gap-[12px] text-[26px] leading-[1.2] tracking-[-0.2px]" data-votes>
          <Side label={axis.left.label} votes={score.left} won={score.pole === axis.left.pole} color={color} align="right" />
          <span className="font-silk text-[12px] leading-none" style={{ color: GREY }}>
            vs
          </span>
          <Side label={axis.right.label} votes={score.right} won={score.pole === axis.right.pole} color={color} align="left" />
        </div>
        <div className="mt-[10px] flex items-end justify-between" style={{ height: EXPLAIN.art.h }}>
          <p className="font-jersey25 text-[18px] leading-[1.45] tracking-[-0.2px]" style={{ color: GREY }} data-description>
            {lines[0]}
            <br />
            {lines[1]}
          </p>
          <div className="flex shrink-0 items-end justify-end" style={{ width: EXPLAIN.art.w, height: EXPLAIN.art.h }}>
            <Image src={picture.src} alt="" width={picture.w * 3} height={picture.h * 3} draggable={false} loading="eager" className="smooth block max-w-none" style={{ width: picture.w, height: picture.h }} />
          </div>
        </div>
        {/* The dots of the cards beside it are the same four: a screen reader gets them once. */}
        <div className="mt-[6px] flex justify-center" aria-hidden={!shown}>
          {AXES.map((a, i) => (
            <button
              key={a.id}
              type="button"
              aria-label={EXPLAINERS[a.id].title}
              aria-current={i === index ? "true" : undefined}
              tabIndex={shown ? 0 : -1}
              onClick={() => onShow(i)}
              className="flex h-[28px] w-[25px] cursor-pointer items-center justify-center"
            >
              <span className="block h-[10px] w-[10px] rounded-full" style={{ background: i === index ? AXIS_COLORS[index] : AXIS_EMPTY }} />
            </button>
          ))}
        </div>
      </article>
    </div>
  );
}

function Side({ label, votes, won, color, align }: { label: string; votes: number; won: boolean; color: string; align: "left" | "right" }) {
  const count = (
    <span className="font-press text-[20px] leading-none" style={{ color: won ? color : "#c4c4c4" }}>
      {votes}
    </span>
  );
  return (
    <span className={`flex items-center gap-[10px] ${align === "right" ? "justify-end" : "justify-start"}`} data-won={won || undefined}>
      {align === "left" && count}
      <span style={{ color: won ? "var(--color-ink)" : "#a9a9a9" }}>{label}</span>
      {align === "right" && count}
    </span>
  );
}

/**
 * A question of the axis shown, flat on the page: its number in the story, "×2"
 * when it counts twice, what was asked, and the choices, each with the pole of
 * this axis it votes for. The pick is the one in the outlined white box (the
 * owner did not want it labelled); the others keep the box's place, so every
 * choice starts on one line.
 */
function Question({ n, q, axis, name, picked, deep, tag }: { n: number; q: ChoiceScreen; axis: AxisDef; name: string; picked: string | undefined; deep: string; tag: string }) {
  const weight = weightOf(q.questionId);
  return (
    <section data-question={q.questionId}>
      <div className="flex items-center gap-[8px]">
        <span className="font-silk text-[14px] leading-none text-white" style={{ background: deep, padding: "5px 8px" }}>
          Q{n}
        </span>
        {weight > 1 && (
          <span className="font-silk text-[12px] leading-none" style={{ color: deep }} title="Counts twice">
            ×{weight}
          </span>
        )}
      </div>
      <p className="font-jersey25 text-ink mt-[8px] text-[18px] leading-[1.25] tracking-[-0.2px]">{promptOf(q, name)}</p>
      <ul className="mt-[8px] flex flex-col">
        {q.choices.map((c) => {
          const on = c.id === picked;
          const pole = poleOn(axis, c);
          // The outline is an outer stepped shape in the type's colour showing 3px around the inner one.
          return (
            <li key={c.id} aria-current={on ? "true" : undefined} className="pixel-chip p-[3px]" style={{ background: on ? deep : undefined }}>
              <div className="pixel-chip flex flex-col items-start gap-[6px] py-[9px]" style={{ background: on ? "#fff" : undefined, paddingInline: EXPLAIN.inset - 3 }}>
                <span className={`font-jersey25 text-[17px] leading-[1.2] tracking-[-0.2px] ${on ? "text-ink" : "text-ink-soft"}`}>{c.text.replace(/\s*\n\s*/g, " ")}</span>
                {pole && (
                  <span className="font-silk text-ink text-[10px] leading-none tracking-[-0.1px] uppercase" style={{ background: tag, padding: "4px 6px" }} data-pole={pole}>
                    {pole === axis.left.pole ? axis.left.label : axis.right.label}
                  </span>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
