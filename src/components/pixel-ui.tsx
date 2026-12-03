"use client";

import Image from "next/image";
import { At } from "@/components/Stage";
import type { Bubble, Choice } from "@/content/story";
import { BUBBLES, CAPTION_COLOR, CAPTION_STYLES, COUNTER, NEXT, PILL, type BubbleSpec, type CaptionStyle, type PillColor, type PillHeight } from "@/content/layout";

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
        style={{ "--pop-origin": spec.origin ?? "50% 100%" } as React.CSSProperties}
      >
        <Image src={`/ui/${spec.asset}`} alt="" width={Math.round(art.w * 2)} height={Math.round(art.h * 2)} className={`h-full w-full ${spec.asset.endsWith(".png") ? "pixel" : ""}`} priority />
      </At>
      {spec.portrait && (
        <At x={spec.portrait.x} y={spec.portrait.y} w={spec.portrait.w} h={spec.portrait.h} className="pop-in" style={{ "--pop-origin": "50% 100%" } as React.CSSProperties}>
          <Image src={`/sprites/${spec.portrait.asset}`} alt="" width={306} height={275} className="smooth h-full w-full" />
        </At>
      )}
      <At
        x={text.x}
        y={text.y + TEXT_DY}
        w={text.w}
        className={`fade-in-late ${FONT[spec.font]} text-[18px] tracking-[-0.2px] ${spec.wrap ? "whitespace-pre-wrap" : "whitespace-pre"}`}
        style={{ color: spec.color, lineHeight: spec.lineHeight }}
      >
        {bubble.text}
      </At>
    </>
  );
}

/** Narration and prompts under the scene: Jersey 25, black, centred (see CAPTION_STYLES). */
export function Caption({ style = "narration", children }: { style?: CaptionStyle; children: React.ReactNode }) {
  const c = CAPTION_STYLES[style];
  return (
    <At
      x={c.box.x}
      y={c.box.y + (c.size >= 24 ? TEXT_DY : 0)}
      w={c.box.w}
      className="font-jersey25 text-center whitespace-pre-wrap"
      style={{ lineHeight: c.lineHeight, color: CAPTION_COLOR, fontSize: c.size, letterSpacing: `${-0.011 * c.size}px` }}
    >
      {typeof children === "string" ? figmaSpaces(children) : children}
    </At>
  );
}

/** Browsers set these fonts 1px higher in the line box than Figma does (18px bubble text, 24px narration). */
const TEXT_DY = 1;

/**
 * Figma counts a space before a line break when it centres the line (not one
 * at the very end of the text); CSS lets it hang. A no-break space is counted,
 * so centred lines land where the frames have them.
 */
function figmaSpaces(text: string): string {
  return text.replace(/ +$/, "").replace(/ (?=\n)/g, "\u00a0");
}

/** "N/11" in the top-left corner: Silkscreen 18px, purple, on a pale chip as wide as the text. */
export function Counter({ value, total }: { value: number; total: number }) {
  return (
    <At
      x={COUNTER.x}
      y={COUNTER.y}
      className="font-silk flex items-center justify-center text-[18px] leading-[1.5] tracking-[-0.2px] whitespace-nowrap"
      style={{ color: COUNTER.color, background: COUNTER.background, padding: COUNTER.pad }}
    >
      <span aria-hidden>
        {value}/{total}
      </span>
      <span className="sr-only">
        Question {value} of {total}
      </span>
    </At>
  );
}

/** NEXT>> (Jersey 25 32px, purple) at the frame's y. */
export function NextButton({ onClick, y = 802 }: { onClick: () => void; y?: number }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Next"
      className="font-jersey25 absolute flex cursor-pointer items-start text-left leading-none whitespace-nowrap active:translate-y-[2px]"
      style={{ left: NEXT.x - 12, top: y - 12, width: NEXT.w + 24, height: NEXT.h + 24, paddingLeft: 12, paddingTop: 12, fontSize: NEXT.size, color: NEXT.color }}
    >
      NEXT&gt;&gt;
    </button>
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
            className={`font-jersey25 text-ink-soft absolute inset-x-2 top-0 flex items-center justify-center text-center text-[18px] tracking-[-0.2px] whitespace-pre ${tall ? "bottom-[8px] leading-[1.2]" : "bottom-[5px] leading-[1.5]"}`}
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

/**
 * Text with some phrases emphasised (a type description and its `highlights`).
 * `style` is how the emphasis looks: the result screen colours the phrases,
 * the collection's type panel marks them.
 */
export function Highlighted({ text, phrases, style, className }: { text: string; phrases: readonly string[]; style?: React.CSSProperties; className?: string }) {
  if (phrases.length === 0) return <>{text}</>;
  const pattern = new RegExp(`(${phrases.map((p) => p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})`);
  return (
    <>
      {text.split(pattern).map((part, i) =>
        phrases.includes(part) ? (
          <mark key={i} className={className} style={{ background: "none", color: "inherit", ...style }}>
            {part}
          </mark>
        ) : (
          <span key={i}>{part}</span>
        ),
      )}
    </>
  );
}

/** Top-left back arrow: "<<" in Silkscreen, the mirror of the story's NEXT>> button; 44px tap target. */
export function BackArrow({ x = 8, y = 20, color = "#1e1e1e", label, onClick }: { x?: number; y?: number; color?: string; label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="font-silk absolute z-10 flex cursor-pointer items-center justify-center text-[24px] leading-none active:translate-x-[-2px]"
      style={{ left: x, top: y, width: 48, height: 44, color }}
    >
      &lt;&lt;
    </button>
  );
}
