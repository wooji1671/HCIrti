"use client";

import { QRCodeSVG } from "qrcode.react";
import { useLayoutEffect, useRef } from "react";
import type { PublicCard } from "@/content/card";
import { TYPES, isTypeCode } from "@/content/types";

/**
 * The shareable card (Figma Flow → 명함 → "명함 이미지", 369×431): name and
 * affiliation on top;
 * the character with its type code, type name, collaboration style and
 * personality; the greeting beside a "Tag me" QR code; and the contact line in
 * the footer band. Tinted with the type's colours like screens 15 and 16. The
 * same component is shown to the owner, to whoever scans the QR, and is what
 * "save image" exports, so it uses plain CSS only (no masks or transforms).
 */
export const CARD_SIZE = { w: 369, h: 431 } as const;

const CREAM = "#fffdfa";
const INK = "#1e1e1e";
/** QR modules stay near-black on white whatever the type colour, so every phone can read them.
 *  Long self-contained links use the lowest error correction, for bigger modules. */
const QR_INK = "#2a2238";

export function MyCard({ card, link, qr = true, ref }: { card: PublicCard; link: string | null; /** false: a friend's card kept in the collection needs no QR; the greeting takes the whole width, centred. */ qr?: boolean; ref?: React.Ref<HTMLDivElement> }) {
  const type = isTypeCode(card.type) ? TYPES[card.type] : TYPES.TSVX;
  const { soft, deep } = type.accent;
  const isEmail = /^[^\s@]+@[^\s@]+$/.test(card.contact);

  return (
    <div ref={ref} className="relative" style={{ width: CARD_SIZE.w, height: CARD_SIZE.h }}>
      {/* pixel frame: the type colour, then the cream face inset by 4px */}
      <div className="absolute inset-0" style={{ background: deep, clipPath: stepped(8, 4) }} />
      <div className="absolute inset-[4px]" style={{ background: CREAM, clipPath: stepped(6, 2) }} />

      <Fit mode="width" max={24} min={11} className="font-press absolute text-center leading-[1.5] tracking-[-0.01em] whitespace-nowrap" style={{ left: 22, top: card.affiliation ? 20 : 28, width: 325, color: INK }}>
        {card.name}
      </Fit>
      {card.affiliation && (
        <Fit mode="width" max={16} min={10} className="font-silk text-bubble-text absolute text-center leading-[1.4] font-bold tracking-[-0.1px] whitespace-nowrap uppercase" style={{ left: 22, top: 58, width: 325 }}>
          {card.affiliation}
        </Fit>
      )}

      {/* character on a soft pixel tile */}
      <div className="absolute" style={{ left: 29, top: 92, width: 118, height: 120, background: soft, clipPath: stepped(6, 3) }} />
      <div className="absolute flex items-end justify-center" style={{ left: 29, top: 92, width: 118, height: 120, paddingBottom: 6 }}>
        <Avatar code={card.type} />
      </div>

      <div className="absolute flex flex-col items-start" style={{ left: 159, top: 88, width: 190 }}>
        <span className="font-press text-[24px] leading-[1.5] tracking-[-0.01em]" style={{ color: deep }}>
          {type.code}
        </span>
        <span className="font-silk text-bubble-text text-[12px] leading-[1.3] font-bold tracking-[-0.1px] uppercase">{type.name}</span>
        <div className="mt-[8px] flex flex-col items-start gap-[6px]">
          {card.collaboration && <Tag color={soft}>{card.collaboration}</Tag>}
          {card.personality && <Tag color={soft}>{card.personality}</Tag>}
        </div>
      </div>

      {qr ? (
        <>
          <Fit mode="height" max={16} min={10} className="font-silk absolute leading-[1.5] tracking-[-0.01em] break-words" style={{ left: 29, top: 254, width: 188, height: 118, color: INK }}>
            {card.about}
          </Fit>

          <span className="font-silk absolute text-center text-[10px] leading-[1.5] tracking-[-0.1px] uppercase" style={{ left: 231, top: 238, width: 108, color: INK }}>
            Tag me
          </span>
          <div className="absolute" style={{ left: 231, top: 254, width: 108, height: 108, background: deep, clipPath: stepped(4, 2) }} />
          <div className="absolute flex items-center justify-center" style={{ left: 234, top: 257, width: 102, height: 102, background: "#fff" }}>
            {link ? (
              <QRCodeSVG value={link} size={94} level={link.length > 100 ? "L" : "M"} fgColor={QR_INK} bgColor="#ffffff" marginSize={0} title="Card link" style={{ shapeRendering: "crispEdges" }} />
            ) : (
              <span className="font-vt323 text-center text-[12px] leading-tight text-[#8e8e8e]">QR appears when the card is created</span>
            )}
          </div>
        </>
      ) : (
        // No QR: the greeting is centred in the whole space between the tags and the footer band.
        <Fit mode="height" center max={18} min={10} className="font-silk absolute text-center leading-[1.5] tracking-[-0.01em] break-words" style={{ left: 29, top: 236, width: 311, height: 142, color: INK }}>
          {card.about}
        </Fit>
      )}

      {/* footer band: the contact line */}
      <div
        className="absolute flex items-center justify-center gap-[8px] px-[16px]"
        style={{ left: 4, right: 4, bottom: 4, height: 38, background: soft, clipPath: stepped(6, 2, "bottom") }}
      >
        {card.contact && (
          <>
            <span className="font-silk shrink-0 text-[12px] leading-none tracking-[-0.1px] lowercase" style={{ color: INK }}>
              {isEmail ? "email:" : "contact:"}
            </span>
            <Fit mode="width" max={18} min={10} className="font-jersey25 min-w-0 leading-[1.3] tracking-[-0.2px] whitespace-nowrap" style={{ color: INK, maxWidth: 260 }}>
              {card.contact}
            </Fit>
          </>
        )}
      </div>
    </div>
  );
}

function Tag({ color, children }: { color: string; children: React.ReactNode }) {
  return (
    <span className="pixel-chip font-jersey25 text-ink-soft inline-block max-w-full text-[16px] leading-[1.15] tracking-[-0.2px]" style={{ background: color, padding: "5px 9px" }}>
      {children}
    </span>
  );
}

/** The character fitted into the 106×108 tile area, smooth-scaled like the other screens. */
function Avatar({ code }: { code: string }) {
  if (!isTypeCode(code)) return null;
  const t = TYPES[code];
  const s = Math.min(106 / t.avatarSize.w, 106 / t.avatarSize.h);
  return (
    // eslint-disable-next-line @next/next/no-img-element -- a plain <img> is what the image export can inline
    <img src={t.avatar} alt={t.name} width={Math.round(t.avatarSize.w * s)} height={Math.round(t.avatarSize.h * s)} className="smooth block" />
  );
}

/**
 * Text that shrinks (from `max` down to `min` px) until it fits: one line in
 * its width ("width"), or its box height ("height"). Long names, e-mails and
 * greetings stay inside the card. `center` (height mode) also centres the text
 * vertically in the box.
 */
function Fit({ mode, max, min, center = false, className, style, children }: { mode: "width" | "height"; max: number; min: number; center?: boolean; className: string; style: React.CSSProperties; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    let alive = true;
    const fit = () => {
      if (!alive) return;
      for (let size = max; size >= min; size -= 0.5) {
        el.style.fontSize = `${size}px`;
        // Centred text overflows above and below, which scrollHeight does not show: measure the text itself.
        const fits = mode === "width" ? el.scrollWidth <= el.clientWidth + 0.5 : (inner.current ? inner.current.offsetHeight : el.scrollHeight) <= el.clientHeight + 0.5;
        if (fits) break;
      }
    };
    fit();
    void document.fonts?.ready.then(fit);
    return () => {
      alive = false;
    };
  }, [children, max, min, mode, center]);
  return (
    <div ref={ref} className={`${className} overflow-hidden ${center ? "flex items-center justify-center" : ""}`} style={{ fontSize: max, ...style }}>
      {center ? (
        <div ref={inner} className="w-full">
          {children}
        </div>
      ) : (
        children
      )}
    </div>
  );
}

/**
 * A rectangle with stair-stepped pixel corners, as a CSS clip-path: each corner
 * is a `c` px staircase of `step` px stairs. `only: "bottom"` keeps the top square.
 */
function stepped(c: number, step: number, only?: "bottom"): string {
  // Top-left corner, from the left edge up to the top edge.
  const corner: [number, number][] = [[0, c]];
  for (let k = 1; k * step <= c; k++) corner.push([k * step, c - (k - 1) * step], [k * step, c - k * step]);
  const X = (dx: number, right: boolean) => (right ? `calc(100% - ${dx}px)` : `${dx}px`);
  const Y = (dy: number, bottom: boolean) => (bottom ? `calc(100% - ${dy}px)` : `${dy}px`);
  const pts: string[] = [];
  if (only === "bottom") pts.push("0 0", "100% 0");
  else {
    for (const [x, y] of corner) pts.push(`${X(x, false)} ${Y(y, false)}`);
    for (const [x, y] of [...corner].reverse()) pts.push(`${X(x, true)} ${Y(y, false)}`);
  }
  for (const [x, y] of corner) pts.push(`${X(x, true)} ${Y(y, true)}`);
  for (const [x, y] of [...corner].reverse()) pts.push(`${X(x, false)} ${Y(y, true)}`);
  return `polygon(${pts.join(", ")})`;
}
