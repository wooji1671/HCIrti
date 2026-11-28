"use client";

import { createContext, useContext, useEffect, useRef, useState } from "react";
import { FRAME } from "@/content/layout";

/**
 * A 402×874 canvas (the Figma frame size) scaled uniformly to fit any phone,
 * so every element can use its Figma coordinates verbatim.
 *
 * The frame is "contained" in the viewport: on a phone with a different
 * aspect ratio the leftover space is filled with `background`, never cropped.
 * `window.innerHeight` (not the visual viewport) is used so the on-screen
 * keyboard does not rescale the stage while typing.
 *
 * `fill` (the start and play screens): on a phone held upright the frame is
 * as wide as the screen and as tall as the screen allows, whatever the
 * browser's bars leave, so there are no bars beside the game. The stage is
 * then `useStageHeight()` frame-px tall instead of 874; screens place their
 * parts in <Band>s that stay at the top, stick to the bottom or fit between.
 * Elsewhere (desktop, tablets, landscape, very short screens) the whole
 * 402×874 frame is shown as before.
 *
 * Otherwise, when the screen's shape is within NEAR_FIT of the frame, the stage
 * fills it (a few px trimmed at two edges) instead of leaving thin bars.
 */
export function Stage({
  children,
  background = "#000",
  height = FRAME.h,
  fill = false,
}: {
  children: React.ReactNode;
  background?: string;
  /** Fill a portrait phone's screen edge to edge; children lay out with <Band>. */
  fill?: boolean;
  /** Taller than the frame (the result page): same scale as the play screens, page scrolls.
   *  "auto" measures the content (forms whose height depends on the data). */
  height?: number | "auto";
}) {
  const [scale, setScale] = useState(1);
  /** Frame height when filling the screen (frame px), else null. */
  const [filled, setFilled] = useState<number | null>(null);
  const [measured, setMeasured] = useState<number>(FRAME.h);
  const inner = useRef<HTMLDivElement>(null);
  const frameH = height === "auto" ? measured : (filled ?? height);
  const scrolls = height === "auto" ? measured > FRAME.h : height > FRAME.h;

  useEffect(() => {
    if (height !== "auto" || !inner.current) return;
    const el = inner.current;
    const ro = new ResizeObserver(() => setMeasured(el.scrollHeight));
    ro.observe(el);
    setMeasured(el.scrollHeight);
    return () => ro.disconnect();
  }, [height]);

  useEffect(() => {
    function update() {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const h = fill && !scrolls ? fillHeight(vw, vh) : null;
      setFilled(h);
      setScale(h !== null ? vw / FRAME.w : fitScale(vw, vh, scrolls));
    }
    update();
    window.addEventListener("resize", update);
    window.addEventListener("orientationchange", update);
    return () => {
      window.removeEventListener("resize", update);
      window.removeEventListener("orientationchange", update);
    };
  }, [scrolls, fill]);

  return (
    <div
      className={`flex w-full justify-center ${scrolls ? "min-h-dvh items-start overflow-y-auto" : "h-dvh items-center overflow-hidden"}`}
      style={{ background }}
    >
      <div style={{ width: FRAME.w * scale, height: frameH * scale, position: "relative" }}>
        <div
          ref={inner}
          className={`pixel absolute top-0 left-0 select-none ${height === "auto" ? "" : "overflow-hidden"}`}
          style={{
            width: FRAME.w,
            height: height === "auto" ? undefined : frameH,
            transform: `scale(${scale})`,
            transformOrigin: "top left",
            background,
          }}
        >
          <StageHeight.Provider value={height === "auto" ? FRAME.h : frameH}>
            {children}
          </StageHeight.Provider>
        </div>
      </div>
    </div>
  );
}

const StageHeight = createContext<number>(FRAME.h);

/** Height of the stage in frame px: 874, or the phone's screen height in fill mode. */
export function useStageHeight(): number {
  return useContext(StageHeight);
}

/** Shortest screen (frame px at full width) that fill mode lays out; shorter ones show the whole frame. */
export const MIN_FILL_H = 600;

/** Frame height that fills a portrait screen at full width, or null when fill does not apply. */
export function fillHeight(vw: number, vh: number): number | null {
  if (vw > vh) return null; // landscape, desktop
  const h = vh / (vw / FRAME.w);
  return h >= MIN_FILL_H ? h : null;
}

/**
 * A layer of frame-positioned content in a filling stage. With the stage at
 * 874 it does nothing. Otherwise (d = stage height − 874):
 *   - "bottom": moves down/up by d, so it keeps its distance to the bottom edge;
 *               with `contentBottom`, a shorter screen moves it up only until
 *               that frame y is `margin` above the bottom edge (the frames
 *               leave more room below captions and choices than they need)
 *   - "cover":  full-bleed art and what points into it (scene, bubbles): centred
 *               and scaled up to cover a taller screen; on a shorter one it moves
 *               up with the bottom band (by d, cropping the top of the art), so
 *               text keeps its place on the art, but never so far that
 *               `region[0]` (its topmost bubble) rises above `minTop`
 *   - "fit":    content in `region` (frame y) is centred like "cover" and, if it
 *               does not fit between `minTop` and `bottomGap` above the bottom
 *               edge, shrunk to fit and pinned to `minTop`
 * The wrapper has no size (so it never blocks taps) unless `sized`: then it is
 * the 402×874 frame (for inset-0 art) and ignores taps.
 */
export function Band({
  mode,
  region = [0, FRAME.h],
  minTop = -Infinity,
  bottomGap = -Infinity,
  sized = false,
  contentBottom,
  margin = 0,
  children,
}: {
  mode: "bottom" | "cover" | "fit";
  sized?: boolean;
  contentBottom?: number;
  margin?: number;
  region?: readonly [number, number];
  minTop?: number;
  bottomGap?: number;
  children: React.ReactNode;
}) {
  const H = useStageHeight();
  const d = H - FRAME.h;
  let transform: string | undefined;
  let origin = `${FRAME.w / 2}px ${FRAME.h / 2}px`;
  if (d !== 0) {
    if (mode === "bottom") transform = `translateY(${d < 0 && contentBottom !== undefined ? Math.max(d, H - margin - contentBottom) : d}px)`;
    else if (d > 0)
      transform = `translateY(${d / 2}px)${mode === "cover" ? ` scale(${H / FRAME.h})` : ""}`;
    else {
      const [a, b] = region;
      const lo = minTop;
      const hi = H - bottomGap;
      const f = mode === "fit" ? Math.min(1, (hi - lo) / (b - a)) : 1;
      const t = f < 1 ? lo - a : mode === "cover" ? Math.max(lo - a, d) : Math.max(lo - a, Math.min(d / 2, hi - b));
      if (f < 1) origin = `${FRAME.w / 2}px ${a}px`;
      transform = `translateY(${t}px)${f < 1 ? ` scale(${f})` : ""}`;
    }
  }
  return (
    <div
      className={`absolute top-0 left-0 ${sized ? "pointer-events-none" : ""}`}
      style={{
        width: sized ? FRAME.w : 0,
        height: sized ? FRAME.h : 0,
        overflow: "visible",
        transform,
        transformOrigin: origin,
      }}
    >
      {children}
    </div>
  );
}

/** Fill the screen when that trims at most this share of the frame (≤ 2 % per edge). */
const NEAR_FIT = 1.04;

/** Scale of the 402-wide frame for a viewport: contain, or cover when the shapes nearly match. */
export function fitScale(vw: number, vh: number, scrolls = false): number {
  const contain = Math.min(vw / FRAME.w, vh / FRAME.h);
  if (scrolls) return contain;
  const cover = Math.max(vw / FRAME.w, vh / FRAME.h);
  return cover / contain <= NEAR_FIT ? cover : contain;
}

/** Absolute-positioned box in frame coordinates. */
export function At({
  x,
  y,
  w,
  h,
  className = "",
  style,
  children,
  ...rest
}: {
  x: number;
  y: number;
  w?: number;
  h?: number;
  className?: string;
  style?: React.CSSProperties;
  children?: React.ReactNode;
} & Omit<React.HTMLAttributes<HTMLDivElement>, "style" | "className" | "children">) {
  return (
    <div
      className={`absolute ${className}`}
      style={{ left: x, top: y, width: w, height: h, ...style }}
      {...rest}
    >
      {children}
    </div>
  );
}
