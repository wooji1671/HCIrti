"use client";

import Image from "next/image";
import { At } from "@/components/Stage";
import type { Bubble, Choice } from "@/content/story";
import { BUBBLES, CAPTION_STYLES, COUNTER, NEXT, PILL, SFX, type BubbleSpec, type CaptionStyle, type PillColor, type PillHeight } from "@/content/layout";

const FONT = { jersey20: "font-jersey20", jersey25: "font-jersey25" } as const;

/** Speech bubble: the Figma bubble art (2× PNG export) plus its text block. */
export function SpeechBubble({ bubble }: { bubble: Bubble }) {
  const spec: BubbleSpec = BUBBLES[bubble.preset];
  const { art, text } = spec;
  return (
    <>
      <At
        x={art.x}
        y={art.y}
        w={art.w}
        h={art.h}
        className="pop-in"
        style={{ "--pop-origin": spec.origin ?? "50% 100%", ...(spec.flip ? { transform: "scaleX(-1)" } : {}) } as React.CSSProperties}
      >
        <Image src={`/ui/${spec.asset}`} alt="" width={Math.round(art.w * 2)} height={Math.round(art.h * 2)} className={`h-full w-full ${spec.asset.endsWith(".png") ? "pixel" : ""}`} priority />
      </At>
      {spec.portrait && (
        <At x={spec.portrait.x} y={spec.portrait.y} w={spec.portrait.w} h={spec.portrait.h} className="pop-in" style={{ "--pop-origin": "50% 100%" } as React.CSSProperties}>
          <Image src={`/sprites/${spec.portrait.asset}.png`} alt="" width={400} height={355} className="pixel h-full w-full object-contain" />
        </At>
      )}
      <At
        x={text.x}
        y={text.y}
        w={text.w}
        className={`fade-in-late ${FONT[spec.font]} text-[18px] tracking-[-0.2px] ${spec.wrap ? "whitespace-pre-wrap" : "whitespace-pre"}`}
        style={{ color: spec.color, lineHeight: spec.lineHeight }}
      >
        {bubble.text}
      </At>
    </>
  );
}

/** Bottom narration (Silkscreen white by default; 3-2 / 3-3 use Jersey 25 centred). */
export function Caption({ style = "silk-white", children }: { style?: CaptionStyle; children: React.ReactNode }) {
  const c = CAPTION_STYLES[style];
  return (
    <At
      x={c.box.x}
      y={c.box.y}
      w={c.box.w}
      className={`${c.font === "silk" ? "font-silk" : "font-jersey25"} text-[18px] tracking-[-0.2px] whitespace-pre-wrap ${c.align === "center" ? "text-center" : ""}`}
      style={{ lineHeight: c.lineHeight, color: c.color }}
    >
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

/** "Ring ring!" on frame 7-0. */
export function RingRing() {
  return (
    <>
      {SFX.map((s) => (
        <At key={s.text} x={s.box.x} y={s.box.y} w={s.box.w} className="font-silk text-[20px] leading-[1.5] font-bold tracking-[-0.2px] whitespace-nowrap text-[#f9d782]">
          {s.text}
        </At>
      ))}
    </>
  );
}

/** Choice pills: Figma "Pixelated Group" art with the label centred on top. */
export function Pills({
  choices,
  height,
  colors,
  ys,
  selected,
  onSelect,
}: {
  choices: readonly Choice[];
  height: PillHeight;
  colors: readonly PillColor[];
  ys: readonly number[];
  selected?: string;
  onSelect: (choiceId: string) => void;
}) {
  const p = PILL[height];
  const tall = height === 65;
  return (
    <>
      {choices.map((c, i) => (
        <button
          key={c.id}
          type="button"
          onClick={() => onSelect(c.id)}
          aria-pressed={selected === c.id}
          className={`rise-in absolute cursor-pointer active:translate-y-[2px] ${selected === c.id ? "brightness-95" : ""}`}
          style={{ left: p.x, top: ys[i], width: p.w, height: p.h, "--rise-delay": `${i * 70}ms` } as React.CSSProperties}
        >
          <Image src={`/ui/pill_${colors[i]}_${height}.png`} alt="" width={p.w * 2} height={p.h * 2} className="pixel absolute inset-0 h-full w-full" priority />
          <span
            className={`font-jersey25 text-ink-soft absolute inset-x-2 top-0 flex items-center justify-center text-center text-[18px] tracking-[-0.2px] whitespace-pre ${tall ? "bottom-[4px] leading-[1.2]" : "bottom-[2px] leading-[1.5]"}`}
          >
            {c.text}
          </span>
        </button>
      ))}
    </>
  );
}

/**
 * Flat pixel art (button, card, pill exports are one colour) recoloured
 * through a CSS mask, so screens can use each type's accent colour without
 * one PNG per colour. Fills its parent.
 */
export function Tinted({ asset, color, className = "" }: { asset: string; color: string; className?: string }) {
  const mask = `url(/ui/${asset}.png)`;
  return (
    <div
      aria-hidden
      className={`pixel pointer-events-none absolute inset-0 ${className}`}
      style={{ backgroundColor: color, maskImage: mask, WebkitMaskImage: mask, maskSize: "100% 100%", WebkitMaskSize: "100% 100%", maskRepeat: "no-repeat", WebkitMaskRepeat: "no-repeat" }}
    />
  );
}

/** The 270×65 pixel button (Figma "Pixelated Rectangle 8") in any colour, with a Silkscreen label. */
export function PixelButton({
  x,
  y,
  color,
  label,
  onClick,
  disabled = false,
}: {
  x: number;
  y: number;
  color: string;
  label: string;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="absolute cursor-pointer transition-opacity active:translate-y-[2px] disabled:cursor-default disabled:opacity-40"
      style={{ left: x, top: y, width: 270, height: 65 }}
    >
      <Tinted asset="button_270x65" color={color} />
      <span className="font-silk absolute inset-0 flex items-center justify-center text-[16px] tracking-[-0.2px] text-white uppercase">{label}</span>
    </button>
  );
}

/** 8×8 pixel left arrow, drawn at 3px per pixel (24×24). */
const ARROW_PIXELS = ["...X....", "..XX....", ".XXX....", "XXXXXXXX", "XXXXXXXX", ".XXX....", "..XX....", "...X...."];

/** Top-left back arrow (pixel art) with a 44px tap target. */
export function BackArrow({ x = 10, y = 22, color = "#393638", label, onClick }: { x?: number; y?: number; color?: string; label: string; onClick: () => void }) {
  return (
    <button type="button" aria-label={label} onClick={onClick} className="absolute z-10 flex cursor-pointer items-center justify-center active:translate-x-[-2px]" style={{ left: x, top: y, width: 40, height: 40 }}>
      <svg width="24" height="24" viewBox="0 0 8 8" shapeRendering="crispEdges" aria-hidden>
        {ARROW_PIXELS.flatMap((row, r) => [...row].map((c, i) => (c === "X" ? <rect key={`${r}-${i}`} x={i} y={r} width="1" height="1" fill={color} /> : null)))}
      </svg>
    </button>
  );
}
