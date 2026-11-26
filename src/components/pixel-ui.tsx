"use client";

import Image from "next/image";
import { At } from "@/components/Stage";
import type { Bubble, Choice } from "@/content/story";
import { BUBBLES, CAPTION, COUNTER, NEXT, PILL, type PillColor } from "@/content/layout";

/** Speech bubble: Figma "Pixelated Union" art plus its text block. */
export function SpeechBubble({ bubble }: { bubble: Bubble }) {
  const spec = BUBBLES[bubble.preset];
  const { box, text } = spec;
  return (
    <>
      <At x={box.x} y={box.y} w={box.w} h={box.h}>
        <Image src={`/ui/${spec.asset}.png`} alt="" width={box.w * 2} height={box.h * 2} className="pixel h-full w-full" priority />
      </At>
      <At
        x={text.x}
        y={text.y}
        w={text.w}
        className="font-jersey20 text-[18px] tracking-[-0.2px] whitespace-pre-wrap"
        style={{ color: spec.color, lineHeight: spec.lineHeight }}
      >
        {bubble.text}
      </At>
    </>
  );
}

/** Bottom narration in Silkscreen (frames 1, 2-1). */
export function Caption({ children }: { children: React.ReactNode }) {
  return (
    <At x={CAPTION.x} y={CAPTION.y} w={CAPTION.w} className="font-silk text-[18px] leading-[1.5] tracking-[-0.2px] whitespace-pre-wrap text-white [text-shadow:0_1px_2px_rgba(0,0,0,0.6)]">
      {children}
    </At>
  );
}

/** "0/11" in the top-left corner. */
export function Counter({ value, total }: { value: number; total: number }) {
  return (
    <At x={COUNTER.x} y={COUNTER.y} w={COUNTER.w} className="font-silk text-[18px] leading-[1.5] tracking-[-0.2px] whitespace-nowrap text-white">
      {value}/{total}
    </At>
  );
}

export function NextButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Next"
      className="font-silk absolute cursor-pointer text-left text-[24px] leading-none text-white active:translate-y-[2px]"
      style={{ left: NEXT.x - 12, top: NEXT.y - 12, width: NEXT.w + 24, height: NEXT.h + 24, paddingLeft: 12, paddingTop: 12 }}
    >
      NEXT&gt;&gt;
    </button>
  );
}

/** Choice pills: Figma "Pixelated Group" art with the label centred on top. */
export function Pills({
  choices,
  colors,
  ys,
  selected,
  onSelect,
}: {
  choices: readonly Choice[];
  colors: readonly PillColor[];
  ys: readonly number[];
  selected?: string;
  onSelect: (choiceId: string) => void;
}) {
  return (
    <>
      {choices.map((c, i) => (
        <button
          key={c.id}
          type="button"
          onClick={() => onSelect(c.id)}
          aria-pressed={selected === c.id}
          className={`absolute cursor-pointer transition-transform active:translate-y-[2px] ${selected === c.id ? "brightness-95" : ""}`}
          style={{ left: PILL.x, top: ys[i], width: PILL.w, height: PILL.h }}
        >
          <Image
            src={`/ui/pill_${colors[i]}_50.png`}
            alt=""
            width={PILL.w * 2}
            height={PILL.h * 2}
            className="pixel absolute inset-0 h-full w-full"
            priority
          />
          <span className="font-jersey25 text-ink-soft absolute inset-x-2 top-0 bottom-[2px] flex items-center justify-center text-center text-[18px] leading-[1.5] tracking-[-0.2px] whitespace-pre">
            {c.text}
          </span>
        </button>
      ))}
    </>
  );
}
