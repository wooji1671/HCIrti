"use client";

import Image from "next/image";
import { At } from "@/components/Stage";
import type { Bubble, Choice } from "@/content/story";
import { BUBBLES, CAPTION_STYLES, NEXT, SFX, type CaptionStyle, type PillRow, type Rect } from "@/content/layout";

const FONT = { jersey20: "font-jersey20", jersey25: "font-jersey25" } as const;

/** Speech bubble: Figma "Pixelated Union" art (or the two SVG bubbles) plus its text block. */
export function SpeechBubble({ bubble }: { bubble: Bubble }) {
  const spec = BUBBLES[bubble.preset];
  const { box, text } = spec;
  return (
    <>
      {spec.kind === "image" && (
        <At x={box.x} y={box.y} w={box.w} h={box.h} style={spec.flip ? { transform: "scaleX(-1)" } : undefined}>
          <Image src={`/ui/${spec.asset}.png`} alt="" width={box.w * 2} height={box.h * 2} className="pixel h-full w-full" priority />
        </At>
      )}
      {spec.kind === "dark" && (
        // Figma "Rectangle 17": 274×132 rounded rect with a displacement texture; the SVG carries 8.4px of padding.
        <At x={box.x - 8.4} y={box.y - 8.4} w={box.w + 16.8} h={box.h + 16.8}>
          <Image src="/ui/bubble_dark.svg" alt="" width={291} height={149} className="h-full w-full" priority />
        </At>
      )}
      {spec.kind === "call" && (
        <>
          <At x={box.x - 8.4} y={box.y - 8.4} w={201} h={276}>
            <Image src="/ui/bubble_call.svg" alt="" width={201} height={276} className="h-auto w-full" priority />
          </At>
          {spec.portrait && (
            <At x={spec.portrait.x} y={spec.portrait.y} w={spec.portrait.w} h={spec.portrait.h}>
              <Image src="/sprites/caller.png" alt="" width={400} height={355} className="pixel h-full w-full object-contain" />
            </At>
          )}
        </>
      )}
      <At
        x={text.x}
        y={text.y}
        w={text.w}
        className={`${FONT[spec.font]} text-[18px] tracking-[-0.2px] ${spec.wrap ? "whitespace-pre-wrap" : "whitespace-pre"} ${spec.align === "center" ? "text-center" : ""}`}
        style={{ color: spec.color, lineHeight: spec.lineHeight }}
      >
        {bubble.text}
      </At>
    </>
  );
}

/** Bottom narration (frames 1, 2-1, 3-1, 3-2, 6-0, 7-3, 8-1, 8-2, 10-0). */
export function Caption({ style = "silk-white", children }: { style?: CaptionStyle; children: React.ReactNode }) {
  const c = CAPTION_STYLES[style];
  return (
    <At
      x={c.box.x}
      y={c.box.y}
      w={c.box.w}
      className={`${c.font === "silk" ? "font-silk" : "font-jersey25"} text-[18px] tracking-[-0.2px] whitespace-pre-wrap ${c.align === "center" ? "text-center" : ""}`}
      style={{ color: c.color, lineHeight: c.lineHeight }}
    >
      {children}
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

/** "Ring ring!" on frame 7-0. */
export function RingRing() {
  return (
    <>
      {SFX.map((s) => (
        <At key={s.text} x={s.box.x} y={s.box.y} w={s.box.w} className="font-silk text-[20px] leading-[1.5] font-bold tracking-[-0.2px] text-[#f9d782]">
          {s.text}
        </At>
      ))}
    </>
  );
}

/** Choice pills: Figma "Pixelated Group" art with the label centred on top. */
export function Pills({
  rows,
  choices,
  selected,
  onSelect,
}: {
  rows: readonly PillRow[];
  choices: readonly Choice[];
  selected?: string;
  onSelect: (choiceId: string) => void;
}) {
  return (
    <>
      {choices.map((c, i) => {
        const row = rows[i];
        if (!row) return null;
        const tall = row.box.h > 50;
        return (
          <button
            key={c.id}
            type="button"
            onClick={() => onSelect(c.id)}
            aria-pressed={selected === c.id}
            className={`absolute cursor-pointer transition-transform active:translate-y-[2px] ${selected === c.id ? "brightness-95" : ""}`}
            style={{ left: row.box.x, top: row.box.y, width: row.box.w, height: row.box.h }}
          >
            <Image
              src={`/ui/pill_${row.color}_${row.box.h}.png`}
              alt=""
              width={row.box.w * 2}
              height={row.box.h * 2}
              className="pixel absolute inset-0 h-full w-full"
              priority
            />
            <span
              className={`font-jersey25 text-ink-soft absolute inset-x-2 flex items-center justify-center text-center text-[18px] tracking-[-0.2px] whitespace-pre ${tall ? "leading-[1.2]" : "leading-[1.5]"}`}
              style={{ top: 0, bottom: tall ? 4 : 2 }}
            >
              {c.text}
            </span>
          </button>
        );
      })}
    </>
  );
}

/** Convenience: a rect prop spread. */
export const rect = (r: Rect) => ({ x: r.x, y: r.y, w: r.w, h: r.h });
