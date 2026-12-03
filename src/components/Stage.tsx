"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { MuteButton } from "@/components/Music";
import { BLEED, FRAME } from "@/content/layout";
import { watchViewport } from "@/lib/viewport";

/**
 * How a stage sits on the screen. The frame is always the 402-wide Figma
 * frame scaled uniformly, so every element keeps its Figma coordinates; only
 * the scale and what happens around the frame differ (`.stage` in globals.css):
 *
 *  - "screen" (start, loading): one screen that never scrolls. The whole
 *    frame is shown as large as fits, centred; what is left over is `background`.
 *  - "page" (result, explanation, card pages, collection): an ordinary page.
 *    The frame is as wide as the phone and the page scrolls; on tablets and
 *    desktops it is the same phone-sized column as the game.
 *  - "bleed" (the play screens): the frame is as tall as the screen and is not
 *    clipped, so art drawn wider than the frame (the scene backgrounds are
 *    1240–1672px wide, see <Scene>) continues beside it on phones squatter
 *    than 402:874. Tablets and desktops show a phone-shaped column of it (`BLEED`).
 */
export type StageFit = "screen" | "page" | "bleed";

/**
 * A 402×874 canvas (the Figma frame size) scaled to the device. Element
 * positions never change with the screen size.
 *
 * The scale is worked out in CSS from the screen that `lib/viewport.ts`
 * measures (the visible page area and the safe-area insets, steady while the
 * on-screen keyboard is up or the page is pinch-zoomed), so it is right in the
 * first paint and the same on every browser. The frame stays inside the safe area;
 * `background` reaches the screen's edges, and is also painted on the document
 * so nothing else ever shows around a stage (beside the notch, behind the
 * browser's bars, under the keyboard, when the page is pulled past its end).
 */
export function Stage({
  children,
  background = "#000",
  height = FRAME.h,
  fit = "screen",
  bleed = false,
  compactMute = false,
}: {
  /** The sound button as a smaller chip in the very corner (pages whose first line is as wide as the frame). */
  compactMute?: boolean;
  children: React.ReactNode;
  background?: string;
  fit?: "screen" | "page";
  /** The play screens: fit the screen's height and let content wider than the frame show beside it. */
  bleed?: boolean;
  /** The frame's height when it is not 874 (pages).
   *  "auto" measures the content (pages whose height depends on the data). */
  height?: number | "auto";
}) {
  const [measured, setMeasured] = useState<number>(FRAME.h);
  const inner = useRef<HTMLDivElement>(null);
  const frameH = height === "auto" ? measured : height;
  const mode: StageFit = bleed ? "bleed" : fit;

  useEffect(() => {
    if (height !== "auto" || !inner.current) return;
    const el = inner.current;
    const ro = new ResizeObserver(() => setMeasured(el.scrollHeight));
    ro.observe(el);
    setMeasured(el.scrollHeight);
    return () => ro.disconnect();
  }, [height]);

  // Before paint: the screen's numbers (a no-op when the inline script in <head> has run) and the page's colour.
  useLayoutEffect(() => {
    watchViewport();
  }, []);
  useLayoutEffect(() => {
    paintPage(background);
  }, [background]);

  const frame = (
    <div className="stage-box">
      <div
        ref={inner}
        data-stage-frame
        className={`stage-frame pixel select-none ${height === "auto" || bleed ? "" : "overflow-hidden"}`}
        style={{ height: height === "auto" ? undefined : height, background: bleed ? undefined : background }}
      >
        {/* First in the page for a screen reader (it plays over the speech); `z-20` keeps it on top whatever comes after. */}
        <MuteButton compact={compactMute} />
        {children}
      </div>
    </div>
  );

  // The numbers the CSS works with (the formulas are in globals.css, `.stage`).
  const numbers = { "--frame-w": FRAME.w, "--frame-h": FRAME.h, "--stage-h": frameH, "--bleed-w": BLEED.maxW, "--bleed-phone-w": BLEED.phoneW, "--bleed-crop": BLEED.crop } as React.CSSProperties;
  return (
    <div className="stage" data-stage={mode} style={{ background, ...numbers }}>
      {bleed ? <div className="stage-window">{frame}</div> : frame}
    </div>
  );
}

/**
 * The colour around the stage: the document's own background (overscroll,
 * the strip a browser leaves under a moving bar or the keyboard, the notch's
 * sides) and the browser's bars where they take the page's colour.
 */
function paintPage(color: string): void {
  document.documentElement.style.setProperty("--page-bg", color);
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", color);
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
    <div className={`absolute ${className}`} style={{ left: x, top: y, width: w, height: h, ...style }} {...rest}>
      {children}
    </div>
  );
}
